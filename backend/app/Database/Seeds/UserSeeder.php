<?php

namespace App\Database\Seeds;

use App\Models\UserModel;
use CodeIgniter\Database\Seeder;
use Faker\Factory;
use RuntimeException;

class UserSeeder extends Seeder
{
    public function run()
    {
        // Start clean so the seeder can be re-run safely in development.
        $this->db->table('users')->truncate();

        $faker = Factory::create();
        $faker->seed(2026); // same data every run

        $model   = new UserModel();
        $genders = ['male', 'female', 'other'];

        for ($i = 0; $i < 10; $i++) {
            $gender = $genders[$i % 3];

            $user = [
                'first_name' => $gender === 'female' ? $faker->firstNameFemale() : $faker->firstNameMale(),
                'last_name'  => $faker->lastName(),
                'email'      => $faker->unique()->safeEmail(),
                'gender'     => $gender,
                // I Leave some phones empty to show the field is optional.
                'telephone'  => $i % 4 === 0 ? null : $faker->numerify('+44 7### ######'),
                'age'        => $faker->numberBetween(18, 75),
            ];

            if ($model->insert($user) === false) {
                throw new RuntimeException('Seeding failed: ' . implode(', ', $model->errors()));
            }
        }
    }
}