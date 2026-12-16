<?php

return [
    'office_radius_meters' => (int) env('ATTENDANCE_OFFICE_RADIUS_METERS', 250),
    'clockout_cutoff' => (string) env('ATTENDANCE_CLOCKOUT_CUTOFF', '19:00'),
    'late_tolerance_minutes' => (int) env('ATTENDANCE_LATE_TOLERANCE_MINUTES', 20),
    'early_access_minutes' => (int) env('ATTENDANCE_EARLY_ACCESS_MINUTES', 30),
    'enforce_time_window' => filter_var(env('ATTENDANCE_ENFORCE_TIME_WINDOW', false), FILTER_VALIDATE_BOOLEAN),
    'enforce_work_days' => filter_var(env('ATTENDANCE_ENFORCE_WORK_DAYS', true), FILTER_VALIDATE_BOOLEAN),
    'gps_strict_block_anomaly' => filter_var(env('GPS_STRICT_BLOCK_ANOMALY', false), FILTER_VALIDATE_BOOLEAN),
    'gps_max_accuracy_meters' => (float) env('GPS_MAX_ACCURACY_METERS', 5000),
    'gps_max_sample_age_seconds' => (int) env('GPS_MAX_SAMPLE_AGE_SECONDS', 180),
    'gps_nonce_ttl_seconds' => (int) env('GPS_NONCE_TTL_SECONDS', 300),
    'gps_max_travel_speed_kmh' => (float) env('GPS_MAX_TRAVEL_SPEED_KMH', 250),
    'nominatim_user_agent' => (string) env('NOMINATIM_USER_AGENT', 'PresensiKu/1.0 (https://presensiku.lopyta.com)'),
];
