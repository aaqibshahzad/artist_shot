<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table            = 'users';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = true;
    protected $protectFields    = true;
    protected $allowedFields    = [
        'first_name',
        'last_name',
        'email',
        'gender',
        'telephone',
        'age',
    ];

    // Timestamps
    protected $useTimestamps = true;
    protected $dateFormat    = 'datetime';
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
    protected $deletedField  = 'deleted_at';

    // Validation
    protected $validationRules = [
        'id'         => 'permit_empty|is_natural_no_zero',
        'first_name' => 'required|string|max_length[100]',
        'last_name'  => 'required|string|max_length[100]',
        'email'      => 'required|valid_email|max_length[191]|is_unique[users.email,id,{id}]',
        'gender'     => 'required|in_list[male,female,other]',
        'telephone'  => 'permit_empty|max_length[30]|regex_match[/^\+?[0-9\s\-()]{7,30}$/]',
        'age'        => 'required|is_natural|less_than_equal_to[150]',
    ];

    protected $validationMessages = [
        'email' => [
            'is_unique' => 'This email is already registered.',
        ],
        'gender' => [
            'in_list' => 'Gender must be male, female or other.',
        ],
        'telephone' => [
            'regex_match' => 'Telephone may contain only digits, spaces, +, - and brackets.',
        ],
    ];

    protected $skipValidation       = false;
    protected $cleanValidationRules = true;

    // Return proper types in JSON (MySQL returns numbers as strings)
    protected array $casts = [
        'id'        => 'int',
        'age'       => 'int'
    ];
}