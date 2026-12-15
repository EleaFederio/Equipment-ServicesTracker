<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\User;
use App\Notifications\ServiceMonitoringAlert;
use Illuminate\Support\Collection;

class MonitoringNotifier
{
    /**
     * @param  array<int, User|null>  $specificRecipients
     * @param  array<string, mixed>  $meta
     */
    public function notifyAdminsAndRecipients(
        array $specificRecipients,
        string $title,
        string $message,
        string $category = 'info',
        string $severity = 'info',
        ?string $actionUrl = null,
        array $meta = [],
        ?int $excludeUserId = null,
    ): void {
        $admins = User::query()
            ->where('role', UserRole::Admin->value)
            ->where('is_active', true)
            ->get();

        /** @var Collection<int, User> $recipients */
        $recipients = collect($specificRecipients)
            ->filter(fn (?User $user): bool => $user instanceof User && $user->is_active)
            ->merge($admins)
            ->unique('id');

        if ($excludeUserId !== null) {
            $recipients = $recipients->reject(fn (User $user): bool => $user->id === $excludeUserId);
        }

        $notification = new ServiceMonitoringAlert(
            title: $title,
            message: $message,
            category: $category,
            severity: $severity,
            actionUrl: $actionUrl,
            meta: $meta,
        );

        foreach ($recipients as $recipient) {
            $recipient->notify($notification);
        }
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    public function notifyUser(
        User $recipient,
        string $title,
        string $message,
        string $category = 'info',
        string $severity = 'info',
        ?string $actionUrl = null,
        array $meta = [],
    ): void {
        if (! $recipient->is_active) {
            return;
        }

        $recipient->notify(new ServiceMonitoringAlert(
            title: $title,
            message: $message,
            category: $category,
            severity: $severity,
            actionUrl: $actionUrl,
            meta: $meta,
        ));
    }
}
