<?php

namespace App\Http\Controllers;

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Models\Service;
use App\Models\ServiceStatusLog;
use App\Models\User;
use App\Services\MonitoringNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function __construct(private readonly MonitoringNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $search = trim((string) $request->string('search'));
        $type = trim((string) $request->string('type'));
        $status = trim((string) $request->string('status'));
        $location = trim((string) $request->string('location'));
        $scope = trim((string) $request->string('scope', 'all'));

        $query = Service::query()
            ->with(['owner:id,name,rank,unit'])
            ->withCount(['requests', 'schedules']);

        if ($user->isAdmin()) {
            $query->withCount('feedbacks');
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('serial_number', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($type !== '' && $type !== 'all') {
            $query->where('type', $type);
        }

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($location !== '' && $location !== 'all') {
            $query->where('location', $location);
        }

        if ($scope === 'mine') {
            $query->where('user_id', $user->id);
        }

        $services = $query
            ->latest('updated_at')
            ->get()
            ->map(function (Service $service) use ($user): array {
                return [
                    ...$service->toArray(),
                    'can_manage' => $user->isAdmin(),
                ];
            });

        $locations = Service::query()
            ->select('location')
            ->distinct()
            ->orderBy('location')
            ->pluck('location')
            ->values();

        return Inertia::render('services/index', [
            'isAdmin' => $user->isAdmin(),
            'services' => $services,
            'filters' => [
                'search' => $search,
                'type' => $type !== '' ? $type : 'all',
                'status' => $status !== '' ? $status : 'all',
                'location' => $location !== '' ? $location : 'all',
                'scope' => $scope,
            ],
            'options' => [
                'types' => ServiceType::values(),
                'statuses' => ServiceStatus::values(),
                'locations' => $locations,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'type' => ['required', Rule::in(ServiceType::values())],
            'status' => ['required', Rule::in(ServiceStatus::values())],
            'location' => ['required', 'string', 'max:160'],
            'serial_number' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:3000'],
            'picture' => ['nullable', 'image', 'max:5120'],
            'owner_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $ownerId = $user->id;
        if ($user->isAdmin() && ! empty($validated['owner_id'])) {
            $ownerId = (int) $validated['owner_id'];
        }

        $picturePath = null;
        if ($request->hasFile('picture')) {
            $picturePath = $request->file('picture')?->store('services', 'public');
        }

        $service = Service::create([
            'user_id' => $ownerId,
            'name' => $validated['name'],
            'type' => $validated['type'],
            'status' => $validated['status'],
            'location' => $validated['location'],
            'serial_number' => $validated['serial_number'] ?? null,
            'description' => $validated['description'] ?? null,
            'picture_path' => $picturePath,
        ]);

        ServiceStatusLog::create([
            'service_id' => $service->id,
            'changed_by' => $user->id,
            'previous_status' => null,
            'new_status' => $service->status,
            'notes' => 'Service registered in monitoring system.',
        ]);

        if (in_array($service->status, [ServiceStatus::Damaged->value, ServiceStatus::Lost->value, ServiceStatus::UnderMaintenance->value], true)) {
            $this->notifier->notifyAdminsAndRecipients(
                [$service->owner],
                "Alert: {$service->name} added as {$service->status}",
                "{$service->type} ({$service->code}) at {$service->location} was registered with status {$service->status}.",
                'status_change',
                $service->status === ServiceStatus::UnderMaintenance->value ? 'warning' : 'critical',
                route('services.show', $service),
                ['service_id' => $service->id],
                $user->id,
            );
        }

        return redirect()
            ->route('services.show', $service)
            ->with('success', "Service {$service->name} ({$service->code}) added.");
    }

    public function show(Request $request, Service $service): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $service->load([
            'owner:id,name,email,rank,unit',
            'statusLogs.user:id,name,rank',
            'schedules.assignedUser:id,name,rank,unit',
            'schedules.creator:id,name,rank',
            'requests' => function ($query) use ($user): void {
                if (! $user->isAdmin()) {
                    $query->where('client_id', $user->id);
                }
            },
            'requests.client:id,name,rank,unit',
            'requests.approver:id,name,rank',
        ]);

        if ($user->isAdmin()) {
            $service->load([
                'feedbacks.user:id,name,rank,unit',
                'feedbacks.resolver:id,name,rank',
            ]);
        }

        $assignableUsers = $user->isAdmin()
            ? User::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'rank', 'unit'])
            : [];

        return Inertia::render('services/show', [
            'service' => [
                ...$service->toArray(),
                'can_manage' => $user->isAdmin(),
            ],
            'options' => [
                'types' => ServiceType::values(),
                'statuses' => ServiceStatus::values(),
            ],
            'assignableUsers' => $assignableUsers,
        ]);
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'type' => ['required', Rule::in(ServiceType::values())],
            'status' => ['required', Rule::in(ServiceStatus::values())],
            'location' => ['required', 'string', 'max:160'],
            'serial_number' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:3000'],
            'picture' => ['nullable', 'image', 'max:5120'],
            'remove_picture' => ['nullable', 'boolean'],
            'status_notes' => ['nullable', 'string', 'max:500'],
        ]);

        $previousStatus = $service->status;
        $picturePath = $service->picture_path;

        if (! empty($validated['remove_picture']) && $picturePath !== null) {
            Storage::disk('public')->delete($picturePath);
            $picturePath = null;
        }

        if ($request->hasFile('picture')) {
            if ($picturePath !== null) {
                Storage::disk('public')->delete($picturePath);
            }
            $picturePath = $request->file('picture')?->store('services', 'public');
        }

        $service->update([
            'name' => $validated['name'],
            'type' => $validated['type'],
            'status' => $validated['status'],
            'location' => $validated['location'],
            'serial_number' => $validated['serial_number'] ?? null,
            'description' => $validated['description'] ?? null,
            'picture_path' => $picturePath,
        ]);

        if ($previousStatus !== $service->status) {
            $this->recordStatusChange($service, $user, $previousStatus, $validated['status_notes'] ?? 'Updated service details.');
        }

        return back()->with('success', "Service {$service->name} updated.");
    }

    public function updateStatus(Request $request, Service $service): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $validated = $request->validate([
            'status' => ['required', Rule::in(ServiceStatus::values())],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $previousStatus = $service->status;
        if ($previousStatus !== $validated['status']) {
            $service->update(['status' => $validated['status']]);
            $this->recordStatusChange($service, $user, $previousStatus, $validated['notes'] ?? null);
        }

        return back()->with('success', "Status updated to {$service->status}.");
    }

    public function destroy(Request $request, Service $service): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        if ($service->picture_path !== null) {
            Storage::disk('public')->delete($service->picture_path);
        }

        $name = $service->name;
        $service->delete();

        return redirect()
            ->route('services.index')
            ->with('success', "Service {$name} removed from monitoring.");
    }

    private function recordStatusChange(Service $service, User $actor, string $previousStatus, ?string $notes): void
    {
        ServiceStatusLog::create([
            'service_id' => $service->id,
            'changed_by' => $actor->id,
            'previous_status' => $previousStatus,
            'new_status' => $service->status,
            'notes' => $notes,
        ]);

        $severity = match ($service->status) {
            ServiceStatus::Lost->value, ServiceStatus::Damaged->value => 'critical',
            ServiceStatus::UnderMaintenance->value, ServiceStatus::Decommissioned->value => 'warning',
            ServiceStatus::Active->value => 'success',
            default => 'info',
        };

        $this->notifier->notifyAdminsAndRecipients(
            [$service->owner],
            "Status Change: {$service->name}",
            "{$service->code} changed from {$previousStatus} to {$service->status}".($notes ? " — {$notes}" : '.'),
            'status_change',
            $severity,
            route('services.show', $service),
            ['service_id' => $service->id, 'previous_status' => $previousStatus, 'new_status' => $service->status],
            $actor->id,
        );
    }
}
