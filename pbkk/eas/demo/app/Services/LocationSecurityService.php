<?php

namespace App\Services;

use App\Models\OfficeLocation;
use App\Models\User;
use App\Models\WorkAttendance;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Layanan Validasi Lokasi OpenStreetMap & Pertahanan Anti-Fake GPS Multi-Lapis.
 */
class LocationSecurityService
{
    public function issueChallenge(int $userId): array
    {
        $ttl = max(60, (int) config('attendance.gps_nonce_ttl_seconds', 300));
        $nonce = Str::random(32);
        Cache::put("loc_nonce:{$userId}:{$nonce}", [
            'issued_at' => now()->timestamp,
            'ip' => request()->ip(),
        ], $ttl);

        return [
            'nonce' => $nonce,
            'expires_in' => $ttl,
        ];
    }

    public function consumeChallenge(int $userId, string $nonce): void
    {
        if ($nonce === '') {
            return;
        }

        Cache::forget("loc_nonce:{$userId}:{$nonce}");
    }

    /**
     * Validasi koordinat wajib, 3x sampling, nonce, Haversine WFO/WFA, velocity check, & reverse geocode OSM.
     */
    public function validateAndAnalyze(User $user, array $input, bool $consumeNonce = true): array
    {
        $lat = isset($input['latitude']) ? (float) $input['latitude'] : null;
        $lng = isset($input['longitude']) ? (float) $input['longitude'] : null;
        $accuracy = isset($input['accuracy']) ? (float) $input['accuracy'] : null;
        $nonce = (string) ($input['location_nonce'] ?? '');
        $sampledAtRaw = $input['sampled_at'] ?? null;
        $samples = is_array($input['samples'] ?? null) ? $input['samples'] : [];

        if ($lat === null || $lng === null || $accuracy === null) {
            throw ValidationException::withMessages([
                'location' => 'Izin akses lokasi GPS wajib diaktifkan untuk semua pengguna (termasuk HRD & Admin).',
            ]);
        }

        if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180 || (abs($lat) < 0.0001 && abs($lng) < 0.0001)) {
            throw ValidationException::withMessages([
                'location' => 'Koordinat GPS tidak valid. Silakan klik "Ambil Ulang Lokasi".',
            ]);
        }

        $maxAccuracy = (float) config('attendance.gps_max_accuracy_meters', 5000);
        if ($accuracy <= 0 || $accuracy > $maxAccuracy) {
            throw ValidationException::withMessages([
                'location' => sprintf(
                    'Akurasi GPS belum memenuhi syarat (±%.0fm, maksimal %.0fm). Silakan klik "Ambil Ulang Lokasi" di dekat jendela/area terbuka atau gunakan perangkat dengan GPS aktif.',
                    $accuracy,
                    $maxAccuracy
                ),
            ]);
        }

        // Validasi Nonce Challenge (anti replay / cURL spoofing)
        // Gunakan Cache::get jika consumeNonce=false agar gagal verifikasi wajah/WFO tidak membakar nonce
        $cacheKey = "loc_nonce:{$user->id}:{$nonce}";
        $challenge = $nonce !== ''
            ? ($consumeNonce ? Cache::pull($cacheKey) : Cache::get($cacheKey))
            : null;
        if (! $challenge) {
            throw ValidationException::withMessages([
                'location' => 'Token lokasi kedaluwarsa atau tidak valid. Klik "Ambil Ulang Lokasi" sebelum mengirim presensi.',
            ]);
        }

        // Validasi kesegaran timestamp sampel
        $maxAge = max(30, (int) config('attendance.gps_max_sample_age_seconds', 180));
        if ($sampledAtRaw) {
            try {
                $sampledAt = Carbon::parse($sampledAtRaw);
                if (abs(now()->diffInSeconds($sampledAt)) > $maxAge) {
                    throw ValidationException::withMessages([
                        'location' => "Sampel lokasi sudah terlalu lama (> {$maxAge} detik). Klik \"Ambil Ulang Lokasi\".",
                    ]);
                }
            } catch (ValidationException $e) {
                throw $e;
            } catch (\Throwable) {
                // Abaikan format custom
            }
        }

        // Cek konsistensi multi-sample bila dikirim dari frontend
        $suspicionReasons = [];
        if (count($samples) >= 2) {
            foreach ($samples as $sample) {
                $sLat = (float) ($sample['latitude'] ?? 0);
                $sLng = (float) ($sample['longitude'] ?? 0);
                $jump = $this->haversineMeters($lat, $lng, $sLat, $sLng);
                if ($jump > 500) {
                    throw ValidationException::withMessages([
                        'location' => 'Koordinat GPS melompat ekstrem antar sampel dalam 2 detik (indikasi Fake GPS).',
                    ]);
                }
            }
        }

        // Server-side Impossible Travel / Teleportation Guard
        $latestAttendance = WorkAttendance::where('user_id', $user->id)
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->first();

        if ($latestAttendance && $latestAttendance->latitude !== null && $latestAttendance->longitude !== null) {
            $prevLat = $latestAttendance->checkout_latitude ?? $latestAttendance->latitude;
            $prevLng = $latestAttendance->checkout_longitude ?? $latestAttendance->longitude;
            $prevTime = $latestAttendance->clock_out_at ?? $latestAttendance->clock_in_at;

            if ($prevTime) {
                $distKm = $this->haversineMeters((float) $prevLat, (float) $prevLng, $lat, $lng) / 1000.0;
                $hoursElapsed = max(0.016, abs(now()->diffInSeconds($prevTime)) / 3600.0);
                $speedKmh = $distKm / $hoursElapsed;
                $maxSpeed = (float) config('attendance.gps_max_travel_speed_kmh', 250);

                if ($distKm > 30 && $speedKmh > $maxSpeed) {
                    throw ValidationException::withMessages([
                        'location' => sprintf(
                            'Anomali teleportasi terdeteksi: berpindah %.1f km dengan kecepatan %.0f km/jam dari lokasi presensi terakhir.',
                            $distKm,
                            $speedKmh
                        ),
                    ]);
                }
            }
        }

        // Tentukan WFO vs WFA terhadap OfficeLocation aktif terdekat
        $offices = OfficeLocation::where('is_active', true)->get();
        $nearestOffice = null;
        $minDistance = null;

        foreach ($offices as $office) {
            $dist = $this->haversineMeters($lat, $lng, $office->latitude, $office->longitude);
            if ($minDistance === null || $dist < $minDistance) {
                $minDistance = $dist;
                $nearestOffice = $office;
            }
        }

        $radiusLimit = $nearestOffice?->radius_meters ?? (int) config('attendance.office_radius_meters', 250);
        $ip = (string) request()->ip();
        $ipMatch = $nearestOffice?->allowed_ip_prefix && str_starts_with($ip, $nearestOffice->allowed_ip_prefix);
        $withinRadius = $minDistance !== null && $minDistance <= $radiusLimit;
        $workType = ($withinRadius || $ipMatch) ? 'WFO' : 'WFA';

        // Flag kecurigaan ringan: akurasi terlalu bulat/sempurna (0.5m konstan) atau IP publik mismatch ekstrem
        if ($accuracy < 1.5 && count($samples) >= 3) {
            $allIdentical = collect($samples)->every(fn ($s) => abs(((float) ($s['latitude'] ?? 0)) - $lat) < 1e-9);
            if ($allIdentical) {
                $suspicionReasons[] = 'Koordinat 3 sampel identik tanpa drift satelit alami.';
            }
        }

        $ipMismatch = $this->checkPublicIpMismatch($ip, $lat, $lng);
        if ($ipMismatch) {
            $suspicionReasons[] = $ipMismatch;
        }

        $isSuspicious = count($suspicionReasons) > 0;
        if ($isSuspicious && (bool) config('attendance.gps_strict_block_anomaly', false)) {
            throw ValidationException::withMessages([
                'location' => 'Presensi diblokir oleh kebijakan Strict GPS: ' . implode(' ', $suspicionReasons),
            ]);
        }

        $resolvedAddress = $this->reverseGeocodeOsm($lat, $lng);

        return [
            'office_location_id' => $nearestOffice?->id,
            'work_type' => $workType,
            'latitude' => round($lat, 7),
            'longitude' => round($lng, 7),
            'accuracy_meters' => round($accuracy, 1),
            'distance_meters' => $minDistance !== null ? round($minDistance, 1) : 0.0,
            'location_address' => $resolvedAddress,
            'location_label' => $workType === 'WFO'
                ? ($nearestOffice?->name ?? 'Kantor Pusat (WFO)')
                : 'Luar Radius Kantor (WFA)',
            'is_location_suspicious' => $isSuspicious,
            'suspicion_reason' => $isSuspicious ? implode(' | ', $suspicionReasons) : null,
            'sampled_at' => now(),
        ];
    }

    public function haversineMeters(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $a = sin($dLat / 2) * sin($dLat / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) * sin($dLon / 2);
        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadius * $c;
    }

    public function reverseGeocodeOsm(float $lat, float $lng): string
    {
        $cacheKey = 'osm_rev_' . number_format($lat, 4) . '_' . number_format($lng, 4);

        return Cache::remember($cacheKey, 86400, function () use ($lat, $lng) {
            try {
                $response = Http::timeout(2)
                    ->withHeaders([
                        'User-Agent' => (string) config('attendance.nominatim_user_agent', 'PresensiKu/1.0 (https://presensiku.lopyta.com)'),
                        'Accept-Language' => 'id',
                    ])
                    ->get('https://nominatim.openstreetmap.org/reverse', [
                        'format' => 'jsonv2',
                        'lat' => $lat,
                        'lon' => $lng,
                        'zoom' => 17,
                    ]);

                if ($response->successful() && $display = $response->json('display_name')) {
                    return Str::limit((string) $display, 180);
                }
            } catch (\Throwable) {
                // Fallback koordinat bila offline / nominatim limit
            }

            return sprintf('Koordinat %.6f, %.6f (OpenStreetMap)', $lat, $lng);
        });
    }

    private function checkPublicIpMismatch(string $ip, float $lat, float $lng): ?string
    {
        if ($ip === '127.0.0.1' || $ip === '::1' || str_starts_with($ip, '10.') || str_starts_with($ip, '192.168.')) {
            return null;
        }

        try {
            $geo = Cache::remember("ip_geo_{$ip}", 3600, function () use ($ip) {
                $res = Http::timeout(2)->get("http://ip-api.com/json/{$ip}?fields=status,city,lat,lon,proxy,hosting");
                return $res->successful() && $res->json('status') === 'success' ? $res->json() : null;
            });

            if (! is_array($geo)) {
                return null;
            }

            if (! empty($geo['proxy']) || ! empty($geo['hosting'])) {
                return 'IP publik terdeteksi berasal dari jaringan VPN / Datacenter.';
            }

            if (isset($geo['lat'], $geo['lon'])) {
                $ipDistKm = $this->haversineMeters($lat, $lng, (float) $geo['lat'], (float) $geo['lon']) / 1000.0;
                if ($ipDistKm > 450) {
                    $city = $geo['city'] ?? 'lokasi lain';
                    return sprintf('Selisih lokasi IP (%s) dengan koordinat GPS mencapai %.0f km.', $city, $ipDistKm);
                }
            }
        } catch (\Throwable) {
            return null;
        }

        return null;
    }
}
