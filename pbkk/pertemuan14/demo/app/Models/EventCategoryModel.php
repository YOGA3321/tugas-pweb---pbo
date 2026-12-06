<?php

namespace App\Models;

use CodeIgniter\Model;

class EventCategoryModel extends Model
{
    protected $table         = 'event_categories';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['category_name', 'description'];
}
