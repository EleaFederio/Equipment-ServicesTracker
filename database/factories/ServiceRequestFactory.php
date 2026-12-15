<?php

namespace Database\Factories;

use App\Models\Service;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ServiceRequest>
 */
class ServiceRequestFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $start = now()->addDays(fake()->numberBetween(1, 7));

        return [
            'service_id' => Service::factory(),
            'client_id' => User::factory(),
            'purpose' => fake()->sentence(6),
            'priority' => fake()->randomElement(['low', 'normal', 'high', 'urgent']),
            'status' => 'pending',
            'requested_start_at' => $start,
            'requested_end_at' => (clone $start)->addHours(8),
            'documentation_notes' => fake()->sentence(),
        ];
    }
}
