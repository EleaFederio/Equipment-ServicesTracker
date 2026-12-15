<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $notifications = [
            'unreadCount' => 0,
            'items' => [],
        ];

        if ($user !== null) {
            $notifications = [
                'unreadCount' => $user->unreadNotifications()->count(),
                'items' => $user->notifications()
                    ->latest()
                    ->limit(12)
                    ->get()
                    ->map(function (DatabaseNotification $notification): array {
                        /** @var array<string, mixed> $data */
                        $data = is_array($notification->data) ? $notification->data : [];

                        return [
                            'id' => $notification->id,
                            'title' => (string) ($data['title'] ?? 'System Alert'),
                            'message' => (string) ($data['message'] ?? ''),
                            'category' => (string) ($data['category'] ?? 'info'),
                            'severity' => (string) ($data['severity'] ?? 'info'),
                            'action_url' => $data['action_url'] ?? null,
                            'read_at' => $notification->read_at?->toIso8601String(),
                            'created_at_human' => $notification->created_at?->diffForHumans() ?? 'Just now',
                        ];
                    })
                    ->values()
                    ->all(),
            ];
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'appMeta' => [
                'name' => config('app.name'),
                'version' => config('app.version'),
                'description' => config('app.description'),
                'author' => config('app.author'),
            ],
            'auth' => [
                'user' => $user,
            ],
            'notifications' => $notifications,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
