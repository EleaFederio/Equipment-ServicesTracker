<?php

namespace App\Models;

use Database\Factories\ServiceFeedbackFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $service_id
 * @property int|null $service_request_id
 * @property int $user_id
 * @property string $kind
 * @property string $severity
 * @property int|null $rating
 * @property string $subject
 * @property string $message
 * @property string $status
 * @property string|null $resolution_notes
 * @property int|null $resolved_by
 * @property Carbon|null $resolved_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'service_id',
    'service_request_id',
    'user_id',
    'kind',
    'severity',
    'rating',
    'subject',
    'message',
    'status',
    'resolution_notes',
    'resolved_by',
    'resolved_at',
])]
class ServiceFeedback extends Model
{
    /** @use HasFactory<ServiceFeedbackFactory> */
    use HasFactory;

    protected $table = 'service_feedbacks';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Service, $this>
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * @return BelongsTo<ServiceRequest, $this>
     */
    public function serviceRequest(): BelongsTo
    {
        return $this->belongsTo(ServiceRequest::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
