<?php

namespace Database\Factories;

use App\Models\Service;
use App\Models\ServiceSchedule;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ServiceSchedule>
 */
class ServiceScheduleFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $start = now()->addDays(fake()->numberBetween(-5, 10));

        return [
            'service_id' => Service::factory(),
            'user_id' => User::factory(),
            'assigned_to_user_id' => null,
            'assigned_to_name' => fake()->name(),
            'schedule_type' => fake()->randomElement(['dispatch', 'maintenance']),
            'title' => fake()->sentence(4),
            'status' => fake()->randomElement(['scheduled', 'in_progress', 'completed']),
            'start_at' => $start,
            'end_at' => (clone $start)->addHours(fake()->numberBetween(4, 48)),
            'returned_at' => null,
            'notes' => fake()->sentence(),
        ];
    }
}
