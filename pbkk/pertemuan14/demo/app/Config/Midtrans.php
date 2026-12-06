<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * Konfigurasi Midtrans Payment Gateway untuk TIKETIN.
 */
class Midtrans extends BaseConfig
{
    public bool $isProduction = false;
    public string $merchantId = 'G000000000';
    public string $clientKey  = 'SB-Mid-client-TIKETIN-DEMO-KEY';
    public string $serverKey  = 'SB-Mid-server-TIKETIN-DEMO-KEY';
    public float $adminFee    = 5000.0;

    public function __construct()
    {
        parent::__construct();

        $this->isProduction = filter_var(env('midtrans.isProduction', false), FILTER_VALIDATE_BOOLEAN);
        $this->merchantId   = (string) env('midtrans.merchantId', $this->merchantId);
        $this->clientKey    = (string) env('midtrans.clientKey', $this->clientKey);
        $this->serverKey    = (string) env('midtrans.serverKey', $this->serverKey);
        $this->adminFee     = (float) env('midtrans.adminFee', $this->adminFee);
    }

    /**
     * Mengecek apakah aplikasi memakai kunci Midtrans live/sandbox asli atau placeholder demo.
     */
    public function isPlaceholderKey(): bool
    {
        return $this->serverKey === '' || str_contains($this->serverKey, 'TIKETIN-DEMO-KEY');
    }
}
