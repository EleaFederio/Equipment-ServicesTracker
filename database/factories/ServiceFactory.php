<?php

namespace Database\Factories;

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Service>
 */
class ServiceFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'code' => 'SRV-'.strtoupper(fake()->unique()->bothify('??##')),
            'name' => fake()->randomElement([
                'HMMWV M1151 Tactical Utility Vehicle',
                'JLTV Heavy Guns Carrier',
                'Firing Range Bravo (600m Rifle)',
                'AN/PRC-152 Multiband Tactical Radio',
                'M240B Medium Machine Gun Kit',
                'Forward Medical Aid Station',
                '2nd Recon Combat Engineering Squad',
                'M119A3 105mm Towed Howitzer',
            ]),
            'type' => fake()->randomElement(ServiceType::values()),
            'status' => fake()->randomElement(ServiceStatus::values()),
            'location' => fake()->randomElement([
                'Motor Pool Alpha',
                'Firing Range Bravo',
                'Armory Sector 4',
                'Forward Operating Base Delta',
                'Communications Hub Echo',
                'Depot Charlie',
            ]),
            'serial_number' => 'SN-'.strtoupper(fake()->bothify('####-????')),
            'description' => fake()->sentence(12),
            'picture_path' => null,
        ];
    }
}
