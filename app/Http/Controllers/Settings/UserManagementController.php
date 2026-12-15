<?php

namespace App\Http\Controllers\Settings;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->string('search'));
        $role = trim((string) $request->string('role', 'all'));

        $users = User::query()
            ->withCount(['services', 'serviceRequests', 'serviceFeedbacks'])
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('unit', 'like', "%{$search}%")
                        ->orWhere('rank', 'like', "%{$search}%");
                });
            })
            ->when($role !== '' && $role !== 'all', fn ($q) => $q->where('role', $role))
            ->orderBy('name')
            ->get();

        return Inertia::render('settings/users', [
            'users' => $users,
            'filters' => [
                'search' => $search,
                'role' => $role !== '' ? $role : 'all',
            ],
            'roles' => UserRole::values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(UserRole::values())],
            'unit' => ['nullable', 'string', 'max:120'],
            'rank' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:40'],
            'is_active' => ['boolean'],
        ]);

        User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'unit' => $validated['unit'] ?? null,
            'rank' => $validated['rank'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return back()->with('success', "Account created for {$validated['name']}.");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        abort_if($actor === null, 401);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'role' => ['required', Rule::in(UserRole::values())],
            'is_active' => ['required', 'boolean'],
            'unit' => ['nullable', 'string', 'max:120'],
            'rank' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);

        if ($actor->id === $user->id && (! $validated['is_active'] || $validated['role'] !== UserRole::Admin->value)) {
            return back()->with('error', 'You cannot deactivate or demote your own administrator account.');
        }

        $user->update($validated);

        return back()->with('success', "Updated access and profile for {$user->name}.");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        abort_if($actor === null, 401);

        if ($actor->id === $user->id) {
            return back()->with('error', 'You cannot delete your own administrator account here.');
        }

        $name = $user->name;
        $user->delete();

        return back()->with('success', "Removed user account {$name}.");
    }
}
