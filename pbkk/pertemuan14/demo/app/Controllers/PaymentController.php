<?php

namespace App\Controllers;

use App\Services\PaymentService;
use CodeIgniter\HTTP\ResponseInterface;

class PaymentController extends BaseController
{
    /**
     * Endpoint Webhook HTTP Notification dari Midtrans (verifikasi SHA-512).
     */
    public function midtransCallback(): ResponseInterface
    {
        $payload = $this->request->getJSON(true);
        if (! is_array($payload)) {
            $payload = $this->request->getPost();
        }

        $result = (new PaymentService())->handleWebhookPayload(is_array($payload) ? $payload : []);

        return $this->response
            ->setStatusCode($result['http_code'])
            ->setJSON([
                'ok'      => $result['ok'],
                'message' => $result['message'],
            ]);
    }
}
