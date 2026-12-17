<?php

namespace Tests\Feature;

use App\Database\Seeds\UserSeeder;
use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\DatabaseTestTrait;
use CodeIgniter\Test\FeatureTestTrait;
use CodeIgniter\Test\TestResponse;

/**
 * Integration tests for the USER REST API.
 *
 * Each test runs against a fresh, migrated and seeded test database
 * (SQLite in memory by default, see Config\Database::$tests),
 * so the real routes, controller, model, validation and database are exercised together.
 *
 * @internal
 */
final class UsersApiTest extends CIUnitTestCase
{
    use DatabaseTestTrait;
    use FeatureTestTrait;

    protected $migrate     = true;
    protected $migrateOnce = false;
    protected $refresh     = true;
    protected $namespace   = 'App';
    protected $seed        = UserSeeder::class;

    private function validUser(array $overrides = []): array
    {
        return array_merge([
            'first_name' => 'John',
            'last_name'  => 'Doe',
            'email'      => 'john.doe@example.com',
            'gender'     => 'male',
            'telephone'  => '+44 7700 900123',
            'age'        => 28,
        ], $overrides);
    }

    private function json(TestResponse $response): array
    {
        return json_decode($response->getJSON(), true);
    }

    // ---------------------------------------------------------------
    // GET /users
    // ---------------------------------------------------------------

    public function testIndexReturnsAllSeededUsers(): void
    {
        $result = $this->get('users');

        $result->assertStatus(200);
        $users = $this->json($result);

        $this->assertCount(10, $users);
        $this->assertIsInt($users[0]['id']);
        $this->assertIsInt($users[0]['age']);
    }

    public function testIndexListsNewestUsersFirst(): void
    {
        $this->withBodyFormat('json')->post('users', $this->validUser())->assertStatus(201);

        $users = $this->json($this->get('users'));

        $this->assertSame('john.doe@example.com', $users[0]['email']);

        $ids = array_column($users, 'id');
        $sorted = $ids;
        rsort($sorted);
        $this->assertSame($sorted, $ids);
    }

    // ---------------------------------------------------------------
    // GET /users/{id}
    // ---------------------------------------------------------------

    public function testShowReturnsUser(): void
    {
        $result = $this->get('users/1');

        $result->assertStatus(200);
        $this->assertSame(1, $this->json($result)['id']);
    }

    public function testShowReturns404ForUnknownUser(): void
    {
        $this->get('users/99999')->assertStatus(404);
    }

    // ---------------------------------------------------------------
    // POST /users
    // ---------------------------------------------------------------

    public function testCreateStoresUserAndReturns201(): void
    {
        $result = $this->withBodyFormat('json')->post('users', $this->validUser());

        $result->assertStatus(201);
        $result->assertJSONFragment(['email' => 'john.doe@example.com', 'age' => 28]);
        $this->seeInDatabase('users', ['email' => 'john.doe@example.com']);
    }

    public function testCreateAllowsMissingTelephone(): void
    {
        $data = $this->validUser();
        unset($data['telephone']);

        $result = $this->withBodyFormat('json')->post('users', $data);

        $result->assertStatus(201);
        $result->assertJSONFragment(['telephone' => null]);
    }

    public function testCreateWithInvalidDataReturns422WithFieldErrors(): void
    {
        $result = $this->withBodyFormat('json')->post('users', [
            'first_name' => '',
            'email'      => 'not-an-email',
            'gender'     => 'unknown',
        ]);

        $result->assertStatus(422);
        $errors = $this->json($result)['messages'];

        foreach (['first_name', 'last_name', 'email', 'gender', 'age'] as $field) {
            $this->assertArrayHasKey($field, $errors, "Expected a validation error for {$field}");
        }
        $this->dontSeeInDatabase('users', ['email' => 'not-an-email']);
    }

    public function testCreateWithDuplicateEmailReturns422(): void
    {
        $existingEmail = $this->grabFromDatabase('users', 'email', ['id' => 1]);

        $result = $this->withBodyFormat('json')->post('users', $this->validUser(['email' => $existingEmail]));

        $result->assertStatus(422);
        $this->assertArrayHasKey('email', $this->json($result)['messages']);
    }

    // ---------------------------------------------------------------
    // PUT /users/{id}
    // ---------------------------------------------------------------

    public function testUpdateChangesUserAndReturns200(): void
    {
        $result = $this->withBodyFormat('json')->put('users/1', $this->validUser(['age' => 45]));

        $result->assertStatus(200);
        $result->assertJSONFragment(['id' => 1, 'age' => 45]);
        $this->seeInDatabase('users', ['id' => 1, 'email' => 'john.doe@example.com', 'age' => 45]);
    }

    public function testUpdateKeepingOwnEmailIsAllowed(): void
    {
        $ownEmail = $this->grabFromDatabase('users', 'email', ['id' => 1]);

        $result = $this->withBodyFormat('json')->put('users/1', $this->validUser(['email' => $ownEmail]));

        $result->assertStatus(200);
    }

    public function testUpdateWithAnotherUsersEmailReturns422(): void
    {
        $otherEmail = $this->grabFromDatabase('users', 'email', ['id' => 2]);

        $result = $this->withBodyFormat('json')->put('users/1', $this->validUser(['email' => $otherEmail]));

        $result->assertStatus(422);
        $this->assertArrayHasKey('email', $this->json($result)['messages']);
    }

    public function testUpdateWithMissingFieldsReturns422(): void
    {
        // PUT replaces the whole record, so a partial body must be rejected.
        $result = $this->withBodyFormat('json')->put('users/1', ['age' => 30]);

        $result->assertStatus(422);
        $this->assertArrayHasKey('first_name', $this->json($result)['messages']);
    }

    public function testUpdateUnknownUserReturns404(): void
    {
        $this->withBodyFormat('json')->put('users/99999', $this->validUser())->assertStatus(404);
    }

    // ---------------------------------------------------------------
    // DELETE /users/{id}
    // ---------------------------------------------------------------

    public function testDeleteSoftDeletesUserAndReturns204(): void
    {
        $this->delete('users/1')->assertStatus(204);

        // The API no longer returns the user...
        $this->get('users/1')->assertStatus(404);
        $this->assertCount(9, $this->json($this->get('users')));

        // ...but the row is kept with deleted_at set (soft delete).
        $this->assertNotNull($this->grabFromDatabase('users', 'deleted_at', ['id' => 1]));
    }

    public function testDeleteUnknownUserReturns404(): void
    {
        $this->delete('users/99999')->assertStatus(404);
    }
}
