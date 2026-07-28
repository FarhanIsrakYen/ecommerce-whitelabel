<?php

namespace App\Http\Controllers;

use App\Services\SettingsService;

class ConfigController extends Controller
{
    public function show(SettingsService $settings)
    {
        return response()->json($settings->publicConfig());
    }
}
