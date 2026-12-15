<?php

namespace App\Enums;

enum ServiceStatus: string
{
    case Active = 'Active';
    case UnderMaintenance = 'Under Maintenance';
    case Inactive = 'Inactive';
    case InUse = 'In Use';
    case Decommissioned = 'Decommissioned';
    case Lost = 'Lost';
    case Damaged = 'Damaged';

    /**
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
