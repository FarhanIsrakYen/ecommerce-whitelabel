<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://127.0.0.1:5173'),
    'admin_action_token' => env('ADMIN_ACTION_TOKEN', 'local-admin-action-token'),
    'telegram' => [
        'bot_token' => env('TELEGRAM_BOT_TOKEN'),
        'admin_chat_id' => env('TELEGRAM_ADMIN_CHAT_ID'),
    ],
    'cloudflare_images' => [
        'account_id' => env('CLOUDFLARE_ACCOUNT_ID'),
        'api_token' => env('CLOUDFLARE_IMAGES_API_TOKEN'),
        'delivery_base' => env('CLOUDFLARE_IMAGES_DELIVERY_BASE'),
    ],
];
