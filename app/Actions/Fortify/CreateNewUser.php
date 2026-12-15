<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
            'unit' => ['nullable', 'string', 'max:120'],
            'rank' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:40'],
        ])->validate();

        return User::create([
            'name' => $input['name'],
            'email' => $input['email'],
            'password' => $input['password'],
            'role' => UserRole::Client->value,
            'is_active' => true,
            'unit' => $input['unit'] ?? null,
            'rank' => $input['rank'] ?? null,
            'phone' => $input['phone'] ?? null,
        ]);
    }
}
