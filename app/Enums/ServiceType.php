<?php

namespace App\Enums;

enum ServiceType: string
{
    case Vehicle = 'Vehicle';
    case Equipment = 'Equipment';
    case Facility = 'Facility';
    case Personnel = 'Personnel';
    case Weapon = 'Weapon';

    /**
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
