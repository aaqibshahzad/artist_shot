<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * Cross-Origin Resource Sharing (CORS) Configuration
 *
 * Lets the React app (a different origin) call this API.
 * Allowed origins come from .env so no environment-specific URL is hard-coded.
 */
class Cors extends BaseConfig
{
    public array $default = [
        'allowedOrigins'         => [],
        'allowedOriginsPatterns' => [],
        'supportsCredentials'    => false,
        'allowedHeaders'         => ['Content-Type', 'Accept'],
        'exposedHeaders'         => [],
        'allowedMethods'         => ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        'maxAge'                 => 7200,
    ];

    public function __construct()
    {
        parent::__construct();

        // Comma-separated list, e.g. "http://localhost:3000,https://my-app.vercel.app"
        $origins = (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:3000');

        $this->default['allowedOrigins'] = array_values(array_filter(
            array_map('trim', explode(',', $origins))
        ));
    }
}
