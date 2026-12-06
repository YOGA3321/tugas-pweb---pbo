<?php

namespace App\Models;

use CodeIgniter\Model;

class PaymentModel extends Model
{
    protected $table         = 'payments';
    protected $primaryKey    = 'id';
    protected $allowedFields = [
        'booking_id', 'payment_reference', 'payment_method', 'snap_token', 'amount', 'payment_status', 'paid_at',
    ];
}
