<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminPortalLogin
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->session()->forget(['login.id', 'login.remember']);

        $response = $next($request);
        $guard = Auth::guard('web');
        $user = $guard->user();

        if ($user !== null) {
            if ($user->isAdmin()) {
                return $response;
            }

            $guard->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('admin.login')
                ->withErrors(['email' => 'This portal is for command administrators only.']);
        }

        $pendingUserId = $request->session()->get('login.id');
        if ($pendingUserId !== null) {
            $pendingUser = User::query()->whereKey($pendingUserId)->first();

            if ($pendingUser === null || ! $pendingUser->isAdmin()) {
                $request->session()->forget(['login.id', 'login.remember']);

                return redirect()
                    ->route('admin.login')
                    ->withErrors(['email' => 'This portal is for command administrators only.']);
            }
        }

        return $response;
    }
}
