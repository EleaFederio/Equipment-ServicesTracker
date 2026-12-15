<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $system_code
 * @property string $protocol
 * @property string|null $endpoint_url
 * @property string|null $api_key_hash
 * @property string|null $api_key_preview
 * @property bool $is_enabled
 * @property Carbon|null $last_synced_at
 * @property string|null $last_sync_status
 * @property string|null $last_sync_message
 * @property int $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name',
    'system_code',
    'protocol',
    'endpoint_url',
    'api_key_hash',
    'api_key_preview',
    'is_enabled',
    'last_synced_at',
    'last_sync_status',
    'last_sync_message',
    'created_by',
])]
#[Hidden(['api_key_hash'])]
class MilitaryIntegration extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'last_synced_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
