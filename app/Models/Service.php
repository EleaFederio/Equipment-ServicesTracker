<?php

namespace App\Models;

use Database\Factories\ServiceFactory;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $user_id
 * @property string $code
 * @property string $name
 * @property string $type
 * @property string $status
 * @property string $location
 * @property string|null $serial_number
 * @property string|null $description
 * @property string|null $picture_path
 * @property-read string|null $picture_url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'user_id',
    'code',
    'name',
    'type',
    'status',
    'location',
    'serial_number',
    'description',
    'picture_path',
])]
#[Appends(['picture_url'])]
class Service extends Model
{
    /** @use HasFactory<ServiceFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (Service $service): void {
            if (empty($service->code)) {
                $service->code = 'SRV-'.strtoupper(Str::random(6));
            }
        });
    }

    public function getPictureUrlAttribute(): ?string
    {
        if (! $this->picture_path) {
            return null;
        }

        if (str_starts_with($this->picture_path, 'http://') || str_starts_with($this->picture_path, 'https://') || str_starts_with($this->picture_path, '/')) {
            return $this->picture_path;
        }

        return '/media/'.$this->picture_path;
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return HasMany<ServiceStatusLog, $this>
     */
    public function statusLogs(): HasMany
    {
        return $this->hasMany(ServiceStatusLog::class)->latest();
    }

    /**
     * @return HasMany<ServiceSchedule, $this>
     */
    public function schedules(): HasMany
    {
        return $this->hasMany(ServiceSchedule::class)->orderBy('start_at');
    }

    /**
     * @return HasMany<ServiceRequest, $this>
     */
    public function requests(): HasMany
    {
        return $this->hasMany(ServiceRequest::class)->latest();
    }

    /**
     * @return HasMany<ServiceFeedback, $this>
     */
    public function feedbacks(): HasMany
    {
        return $this->hasMany(ServiceFeedback::class)->latest();
    }
}
