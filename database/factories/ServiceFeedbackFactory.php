<?php

namespace Database\Factories;

use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ServiceFeedback>
 */
class ServiceFeedbackFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $kind = fake()->randomElement(['feedback', 'issue']);

        return [
            'service_id' => Service::factory(),
            'service_request_id' => null,
            'user_id' => User::factory(),
            'kind' => $kind,
            'severity' => $kind === 'issue' ? fake()->randomElement(['medium', 'high', 'critical']) : 'low',
            'rating' => $kind === 'feedback' ? fake()->numberBetween(3, 5) : null,
            'subject' => fake()->sentence(5),
            'message' => fake()->paragraph(),
            'status' => 'open',
        ];
    }
}
