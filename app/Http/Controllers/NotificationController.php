<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function markAsRead(Request $request, string $id): RedirectResponse
    {
        $user = $request->user();
        if ($user !== null) {
            $notification = $user->notifications()->where('id', $id)->first();
            $notification?->markAsRead();
        }

        return back();
    }

    public function markAllAsRead(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user !== null) {
            $user->unreadNotifications->markAsRead();
        }

        return back();
    }
}
