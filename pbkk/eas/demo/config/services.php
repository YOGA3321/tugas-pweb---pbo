<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'azure_face' => [
        'driver' => env('FACE_DRIVER', 'browser'),
        'key' => env('AZURE_FACE_KEY', ''),
        'secondary_key' => env('AZURE_FACE_KEY_2') ?: env('AZURE_FACE_KEY_SECONDARY', ''),
        'endpoint' => env('AZURE_FACE_ENDPOINT', ''),
        'max_distance' => (float) env('FACE_MAX_DISTANCE', 0.48),
        'min_confidence' => (float) env('AZURE_FACE_MIN_CONFIDENCE', 0.60),
    ],

];
