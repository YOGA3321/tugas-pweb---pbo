<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserFaceData;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Layanan Face Recognition Dual-Driver ('browser' 128D vektor atau 'azure' Cognitive Services).
 */
class FaceRecognitionService
{
    public function activeDriver(): string
    {
        return (string) config('services.azure_face.driver', 'browser') === 'azure' ? 'azure' : 'browser';
    }

    public function maxAllowedDistance(): float
    {
        return (float) config('services.azure_face.max_distance', 0.48);
    }

    /**
     * Memastikan data biometrik tersimpan kompatibel dengan driver aktif saat ini ('browser' vs 'azure').
     */
    public function isReadyForActiveDriver(?UserFaceData $faceData): bool
    {
        if (! $faceData || $faceData->status !== 'scanned') {
            return false;
        }

        if ($this->activeDriver() === 'azure') {
            return (bool) ($faceData->image_path && Storage::disk('local')->exists($faceData->image_path));
        }

        return $faceData->getDescriptorVector() !== null;
    }

    public function hasDriverMismatch(?UserFaceData $faceData): bool
    {
        return (bool) ($faceData && $faceData->status === 'scanned' && ! $this->isReadyForActiveDriver($faceData));
    }

    public function enroll(User $user, ?array $descriptor, ?string $snapshotBase64, ?float $qualityScore = null): UserFaceData
    {
        $driver = $this->activeDriver();
        $oldImagePath = $user->faceData?->image_path;

        if ($driver === 'browser') {
            if (! is_array($descriptor) || count($descriptor) !== 128) {
                throw ValidationException::withMessages([
                    'face' => 'Ekstraksi vektor wajah (128D) belum berhasil. Pastikan wajah menghadap jelas ke kamera.',
                ]);
            }

            $snapshotPath = $this->saveBase64Image(
                $snapshotBase64,
                "faces/user_{$user->id}_" . now()->format('YmdHis_u')
            );

            $record = UserFaceData::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'driver' => 'browser',
                    'face_descriptor' => json_encode(array_map('floatval', $descriptor)),
                    'image_path' => $snapshotPath ?? $oldImagePath,
                    'quality_score' => $qualityScore ?? 92.0,
                    'status' => 'scanned',
                    'error_message' => null,
                    'last_scanned_at' => now(),
                ]
            );

            if ($snapshotPath && $oldImagePath && $oldImagePath !== $snapshotPath) {
                $this->deleteStoredFile($oldImagePath);
            }

            return $record;
        }

        // Adapter Azure Cognitive Services Face API (selaras dengan prodistik)
        $snapshotPath = $this->saveBase64Image(
            $snapshotBase64,
            "faces/user_{$user->id}_" . now()->format('YmdHis_u')
        );
        if (! $snapshotPath) {
            throw ValidationException::withMessages(['face' => 'Foto wajah wajib diambil untuk pendaftaran Azure Face AI.']);
        }

        try {
            $rawBytes = Storage::disk('local')->get($snapshotPath);
            $azureData = $this->detectAzureFace($rawBytes);
        } catch (\Throwable $e) {
            $this->deleteStoredFile($snapshotPath);
            throw $e;
        }

        $record = UserFaceData::updateOrCreate(
            ['user_id' => $user->id],
            [
                'driver' => 'azure',
                'face_descriptor' => null,
                'persisted_face_id' => $azureData['faceId'] ?? null,
                'image_path' => $snapshotPath,
                'quality_score' => $azureData['quality_score'] ?? 95.0,
                'status' => 'scanned',
                'error_message' => null,
                'last_scanned_at' => now(),
            ]
        );

        if ($oldImagePath && $oldImagePath !== $snapshotPath) {
            $this->deleteStoredFile($oldImagePath);
        }

        return $record;
    }

    /**
     * Verifikasi foto/vektor live terhadap data wajah user yang login.
     *
     * @return array{is_identical:bool, confidence:float, distance:float, snapshot_path:?string}
     */
    public function verifyForUser(
        User $user,
        ?array $liveDescriptor,
        ?string $snapshotBase64,
        bool $saveSnapshot = true,
        string $snapshotPrefix = 'attendance-snaps/'
    ): array {
        $faceData = $user->faceData;
        if (! $faceData || $faceData->status !== 'scanned') {
            throw ValidationException::withMessages([
                'face' => 'Data wajah Anda belum terdaftar. Silakan hubungi HRD atau Super Admin untuk pendaftaran biometrik wajah.',
            ]);
        }

        if ($this->activeDriver() === 'browser') {
            $enrolled = $faceData->getDescriptorVector();
            if (! $enrolled) {
                throw ValidationException::withMessages([
                    'face' => 'Data wajah Anda terdaftar pada mode sebelumnya tanpa vektor 128D. Hubungi HRD/Admin untuk pendaftaran ulang wajah.',
                ]);
            }
            if (! is_array($liveDescriptor) || count($liveDescriptor) !== 128) {
                throw ValidationException::withMessages([
                    'face' => 'Wajah belum terdeteksi kamera dengan benar. Silakan ulangi pemindaian wajah.',
                ]);
            }

            $distance = $this->euclideanDistance($enrolled, array_map('floatval', $liveDescriptor));
            $maxDist = $this->maxAllowedDistance();
            $isMatch = $distance <= $maxDist;
            $confidence = max(0.0, min(99.9, round((1.0 - min(1.0, $distance)) * 100.0, 1)));

            if (! $isMatch) {
                throw ValidationException::withMessages([
                    'face' => sprintf(
                        'Verifikasi wajah gagal (Kecocokan %.1f%%, jarak %.3f > %.2f). Wajah tidak sesuai dengan pemilik akun %s.',
                        $confidence,
                        $distance,
                        $maxDist,
                        $user->name
                    ),
                ]);
            }

            $snapshotPath = $saveSnapshot
                ? $this->saveBase64Image(
                    $snapshotBase64,
                    rtrim($snapshotPrefix, '/') . '/' . $user->id . '_' . now()->format('Ymd_His_u')
                )
                : null;

            return [
                'is_identical' => true,
                'confidence' => $confidence,
                'distance' => round($distance, 4),
                'snapshot_path' => $snapshotPath,
            ];
        }

        // Adapter Azure Cognitive Services Face Verification (1-to-1 /detect + /verify sesuai prodistik)
        $liveBytes = $this->decodeBase64Bytes($snapshotBase64);
        if (! $liveBytes) {
            throw ValidationException::withMessages(['face' => 'Snapshot wajah live wajib disertakan untuk verifikasi Azure Face AI.']);
        }

        if (! $faceData->image_path || ! Storage::disk('local')->exists($faceData->image_path)) {
            throw ValidationException::withMessages([
                'face' => "File foto wajah terdaftar milik {$user->name} tidak ditemukan di server. Hubungi HRD/Admin untuk pendaftaran ulang.",
            ]);
        }

        $enrolledBytes = Storage::disk('local')->get($faceData->image_path);

        $liveFace = $this->detectAzureFace($liveBytes);
        $storedFace = $this->detectAzureFace($enrolledBytes);
        $verifyResult = $this->verifyAzureFaceIds($liveFace['faceId'], $storedFace['faceId']);

        $minConf = (float) config('services.azure_face.min_confidence', 0.60);
        $rawConf = (float) ($verifyResult['confidence'] ?? 0.0);
        $confidencePct = round($rawConf * 100.0, 1);
        $isMatch = (bool) ($verifyResult['is_identical'] ?? false) && $rawConf >= $minConf;

        if (! $isMatch) {
            throw ValidationException::withMessages([
                'face' => sprintf(
                    'Verifikasi Azure Face AI gagal (Kecocokan %.1f%% < %.0f%%). Wajah tidak sesuai dengan pemilik akun %s.',
                    $confidencePct,
                    $minConf * 100,
                    $user->name
                ),
            ]);
        }

        $snapshotPath = $saveSnapshot
            ? $this->saveBase64Image(
                $snapshotBase64,
                rtrim($snapshotPrefix, '/') . '/' . $user->id . '_' . now()->format('Ymd_His_u')
            )
            : null;

        return [
            'is_identical' => true,
            'confidence' => $confidencePct,
            'distance' => round(max(0.0, 1.0 - $rawConf), 4),
            'snapshot_path' => $snapshotPath,
        ];
    }

    public function deleteStoredFile(?string $relativePath): void
    {
        if (! $relativePath) {
            return;
        }
        if (Storage::disk('local')->exists($relativePath)) {
            Storage::disk('local')->delete($relativePath);
        }
        if (Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    public function deleteUserFaceFiles(User $user, bool $includeAttendanceSnaps = false): void
    {
        $user->loadMissing('faceData');
        if ($user->faceData?->image_path) {
            $this->deleteStoredFile($user->faceData->image_path);
        }

        if ($includeAttendanceSnaps) {
            foreach ($user->workAttendances()->whereNotNull('face_snapshot_path')->pluck('face_snapshot_path') as $path) {
                $this->deleteStoredFile($path);
            }
            if (class_exists(\App\Models\OvertimeRequest::class)) {
                foreach (\App\Models\OvertimeRequest::where('user_id', $user->id)->whereNotNull('face_snapshot_path')->pluck('face_snapshot_path') as $path) {
                    $this->deleteStoredFile($path);
                }
            }
        }
    }

    /**
     * Resolve authenticated photo endpoint if a stored biometric snapshot exists on private disk.
     */
    public function resolvePhotoUrl(?UserFaceData $faceData): ?string
    {
        if (! $faceData || ! $faceData->image_path || ! Storage::disk('local')->exists($faceData->image_path)) {
            return null;
        }

        return route('face.photo', [
            'user' => $faceData->user_id,
            'v' => $faceData->last_scanned_at?->timestamp ?? 1,
        ], false);
    }

    /**
     * Summarize face enrollment metadata safely for frontend pages without leaking internal disk paths.
     *
     * @return array<string, mixed>|null
     */
    public function summarizeForFrontend(?UserFaceData $faceData): ?array
    {
        if (! $faceData) {
            return null;
        }

        return [
            'status' => $faceData->status,
            'driver' => $faceData->driver,
            'quality_score' => $faceData->quality_score,
            'last_scanned_at' => $faceData->last_scanned_at?->format('d M Y H:i'),
            'descriptor_length' => count($faceData->getDescriptorVector() ?? []),
            'photo_url' => $this->resolvePhotoUrl($faceData),
        ];
    }

    /**
     * @param  float[]  $a
     * @param  float[]  $b
     */
    public function euclideanDistance(array $a, array $b): float
    {
        $sum = 0.0;
        $len = min(count($a), count($b));
        for ($i = 0; $i < $len; $i++) {
            $diff = $a[$i] - $b[$i];
            $sum += $diff * $diff;
        }

        return sqrt($sum);
    }

    private function saveBase64Image(?string $base64, string $basePathWithoutExt): ?string
    {
        if (! $base64) {
            return null;
        }

        $clean = preg_replace('#^data:image/\w+;base64,#i', '', $base64);
        $bytes = base64_decode((string) $clean, true);
        if (! $bytes) {
            return null;
        }

        // Kompresi otomatis ke WebP + resize max lebar 640px (mengikuti standar prodistik agar hemat disk)
        if (function_exists('imagecreatefromstring') && function_exists('imagewebp')) {
            $src = @imagecreatefromstring($bytes);
            if ($src !== false) {
                $origW = imagesx($src);
                $dst = $src;
                if ($origW > 640 && function_exists('imagescale')) {
                    $scaled = @imagescale($src, 640);
                    if ($scaled !== false) {
                        $dst = $scaled;
                    }
                }

                ob_start();
                $ok = @imagewebp($dst, null, 82);
                $webpBytes = ob_get_clean();
                unset($dst, $src);

                if ($ok && is_string($webpBytes) && $webpBytes !== '') {
                    $path = "{$basePathWithoutExt}.webp";
                    Storage::disk('local')->put($path, $webpBytes);

                    return $path;
                }
            }
        }

        $fallbackPath = "{$basePathWithoutExt}.jpg";
        Storage::disk('local')->put($fallbackPath, $bytes);

        return $fallbackPath;
    }

    private function decodeBase64Bytes(?string $base64): ?string
    {
        if (! $base64) {
            return null;
        }

        $clean = preg_replace('#^data:image/\w+;base64,#i', '', $base64);
        $bytes = base64_decode((string) $clean, true);

        return $bytes ?: null;
    }

    private function toAzureCompatibleBytes(string $bytes): string
    {
        // Azure Face API /detect hanya menerima JPEG/PNG/GIF/BMP; konversi WebP di memori ke JPEG bila perlu
        $isWebp = strlen($bytes) >= 12 && substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP';
        if (! $isWebp || ! function_exists('imagecreatefromstring') || ! function_exists('imagejpeg')) {
            return $bytes;
        }

        $img = @imagecreatefromstring($bytes);
        if ($img === false) {
            return $bytes;
        }

        ob_start();
        $ok = @imagejpeg($img, null, 90);
        $jpgBytes = ob_get_clean();
        unset($img);

        return ($ok && is_string($jpgBytes) && $jpgBytes !== '') ? $jpgBytes : $bytes;
    }

    private function azureCredentials(): array
    {
        $key = trim((string) config('services.azure_face.key', ''), " \t\n\r\0\x0B\"'");
        $secondaryKey = trim((string) config('services.azure_face.secondary_key', ''), " \t\n\r\0\x0B\"'");
        $endpoint = rtrim(trim((string) config('services.azure_face.endpoint', ''), " \t\n\r\0\x0B\"'"), '/');

        if (($key === '' && $secondaryKey === '') || $endpoint === '') {
            throw ValidationException::withMessages([
                'face' => 'AZURE_FACE_KEY / AZURE_FACE_ENDPOINT belum diisi di .env. Gunakan FACE_DRIVER=browser jika belum memakai Azure Face AI.',
            ]);
        }

        return [
            'primary' => $key !== '' ? $key : $secondaryKey,
            'secondary' => ($secondaryKey !== '' && $secondaryKey !== $key) ? $secondaryKey : null,
            'endpoint' => $endpoint,
        ];
    }

    private function sendAzureRequest(string $url, $body, bool $isBinary)
    {
        $creds = $this->azureCredentials();
        $sendOnce = function (string $subKey) use ($url, $body, $isBinary) {
            $req = Http::withHeaders([
                'Ocp-Apim-Subscription-Key' => $subKey,
                'Content-Type' => $isBinary ? 'application/octet-stream' : 'application/json',
            ])->timeout(15);

            return $isBinary
                ? $req->withBody((string) $body, 'application/octet-stream')->post($url)
                : $req->post($url, $body);
        };

        $response = $sendOnce($creds['primary']);
        if ($response->status() === 401 && $creds['secondary']) {
            $response = $sendOnce($creds['secondary']);
        }

        if ($response->status() === 429) {
            usleep(app()->runningUnitTests() ? 10000 : 750000);
            $response = $sendOnce($creds['primary']);
        }

        return $response;
    }

    private function detectAzureFace(string $bytes): array
    {
        $creds = $this->azureCredentials();
        $endpoint = $creds['endpoint'];
        $payloadBytes = $this->toAzureCompatibleBytes($bytes);

        $urlPrimary = "{$endpoint}/face/v1.0/detect?returnFaceId=true&recognitionModel=recognition_04&detectionModel=detection_01&returnFaceAttributes=qualityForRecognition,occlusion,blur,exposure,noise,headPose";
        $response = $this->sendAzureRequest($urlPrimary, $payloadBytes, true);

        if (! $response->successful() && $response->status() === 400) {
            $urlFallback1 = "{$endpoint}/face/v1.0/detect?returnFaceId=true&recognitionModel=recognition_04&detectionModel=detection_03&returnFaceAttributes=qualityForRecognition,occlusion,headPose";
            $response = $this->sendAzureRequest($urlFallback1, $payloadBytes, true);
            if (! $response->successful() && $response->status() === 400) {
                $urlFallback2 = "{$endpoint}/face/v1.0/detect?returnFaceId=true&recognitionModel=recognition_04";
                $response = $this->sendAzureRequest($urlFallback2, $payloadBytes, true);
            }
        }

        if (! $response->successful()) {
            $this->throwAzureError($response, 'detect');
        }

        $faces = $response->json();
        if (! is_array($faces) || count($faces) === 0) {
            throw ValidationException::withMessages([
                'face' => 'Tidak ada wajah terdeteksi oleh Azure Face AI. Pastikan pencahayaan cukup dan wajah menghadap lurus ke kamera.',
            ]);
        }

        if (count($faces) > 1) {
            throw ValidationException::withMessages([
                'face' => 'Terdeteksi ' . count($faces) . ' wajah dalam frame. Pastikan hanya ada tepat 1 wajah di kamera.',
            ]);
        }

        $face = $faces[0];
        $attrs = $face['faceAttributes'] ?? [];
        $glasses = strtolower((string) ($attrs['glasses'] ?? ''));
        if ($glasses === 'sunglasses' || $glasses === 'swimminggoggles') {
            throw ValidationException::withMessages([
                'face' => 'Wajah terdeteksi memakai kacamata hitam. Lepas kacamata gelap agar area mata terbaca jelas.',
            ]);
        }

        if (! empty($attrs['occlusion']['mouthOccluded']) || ! empty($attrs['occlusion']['eyeOccluded'])) {
            throw ValidationException::withMessages([
                'face' => 'Wajah tertutup masker/tangan pada area mata atau mulut. Pastikan wajah terbuka penuh.',
            ]);
        }

        $face['quality_score'] = 95.0;

        return $face;
    }

    private function verifyAzureFaceIds(string $faceId1, string $faceId2): array
    {
        $creds = $this->azureCredentials();
        $response = $this->sendAzureRequest("{$creds['endpoint']}/face/v1.0/verify", [
            'faceId1' => $faceId1,
            'faceId2' => $faceId2,
        ], false);

        if (! $response->successful()) {
            $this->throwAzureError($response, 'verify');
        }

        $data = $response->json();

        return [
            'is_identical' => (bool) ($data['isIdentical'] ?? false),
            'confidence' => (float) ($data['confidence'] ?? 0.0),
        ];
    }

    private function throwAzureError($response, string $operation): never
    {
        $status = $response->status();
        $json = $response->json();
        $rawMsg = $json['error']['message'] ?? ($response->body() ?: "HTTP {$status}");

        $msg = match ($status) {
            401 => 'Azure Face API Ditolak (401): AZURE_FACE_KEY atau AZURE_FACE_ENDPOINT tidak valid.',
            403 => 'Azure Face API Ditolak (403): Kuota habis atau akses Face Recognition belum aktif di Azure Subscription Anda.',
            404 => 'Azure Face Endpoint tidak ditemukan (404): Periksa kembali AZURE_FACE_ENDPOINT di .env.',
            429 => 'Azure Face API Rate Limit (429): Terlalu banyak permintaan dalam waktu singkat. Coba lagi beberapa detik.',
            default => "Azure Face /{$operation} gagal (HTTP {$status}): {$rawMsg}",
        };

        throw ValidationException::withMessages(['face' => $msg]);
    }
}
