<?php

namespace App\Models;

use Database\Factories\ServiceRequestFactory;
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
 * @property string $request_number
 * @property int $service_id
 * @property int $client_id
 * @property int|null $approved_by
 * @property string $purpose
 * @property string $priority
 * @property string $status
 * @property Carbon $requested_start_at
 * @property Carbon $requested_end_at
 * @property Carbon|null $dispatched_at
 * @property Carbon|null $returned_at
 * @property string|null $return_condition
 * @property string|null $documentation_notes
 * @property string|null $attachment_path
 * @property string|null $admin_notes
 * @property-read string|null $attachment_url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'request_number',
    'service_id',
    'client_id',
    'approved_by',
    'purpose',
    'priority',
    'status',
    'requested_start_at',
    'requested_end_at',
    'dispatched_at',
    'returned_at',
    'return_condition',
    'documentation_notes',
    'attachment_path',
    'admin_notes',
])]
#[Appends(['attachment_url'])]
class ServiceRequest extends Model
{
    /** @use HasFactory<ServiceRequestFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (ServiceRequest $request): void {
            if (empty($request->request_number)) {
                $request->request_number = 'REQ-'.now()->format('Ymd').'-'.strtoupper(Str::random(4));
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'requested_start_at' => 'datetime',
            'requested_end_at' => 'datetime',
            'dispatched_at' => 'datetime',
            'returned_at' => 'datetime',
        ];
    }

    public function getAttachmentUrlAttribute(): ?string
    {
        if (! $this->attachment_path) {
            return null;
        }

        return '/media/'.$this->attachment_path;
    }

    /**
     * @return BelongsTo<Service, $this>
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return HasMany<ServiceFeedback, $this>
     */
    public function feedbacks(): HasMany
    {
        return $this->hasMany(ServiceFeedback::class);
    }
}
