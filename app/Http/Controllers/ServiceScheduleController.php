<?php

namespace App\Http\Controllers;

use App\Enums\ServiceStatus;
use App\Models\Service;
use App\Models\ServiceRequest;
use App\Models\ServiceSchedule;
use App\Models\ServiceStatusLog;
use App\Models\User;
use App\Services\MonitoringNotifier;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceScheduleController extends Controller
{
    public function __construct(private readonly MonitoringNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $monthParam = trim((string) $request->string('month'));
        $typeFilter = trim((string) $request->string('type', 'all'));
        $serviceFilter = trim((string) $request->string('service_id', 'all'));

        $anchor = preg_match('/^\d{4}-\d{2}$/', $monthParam) === 1
            ? CarbonImmutable::createFromFormat('Y-m', $monthParam)->startOfMonth()
            : CarbonImmutable::now()->startOfMonth();

        $rangeStart = $anchor->startOfWeek()->subDays(7);
        $rangeEnd = $anchor->endOfMonth()->endOfWeek()->addDays(7);

        $schedulesQuery = ServiceSchedule::query()
            ->with([
                'service:id,code,name,type,status,location,user_id',
                'assignedUser:id,name,rank,unit',
                'creator:id,name,rank',
            ])
            ->where('end_at', '>=', $rangeStart)
            ->where('start_at', '<=', $rangeEnd)
            ->orderBy('start_at');

        if ($typeFilter !== '' && $typeFilter !== 'all') {
            $schedulesQuery->where('schedule_type', $typeFilter);
        }

        if ($serviceFilter !== '' && $serviceFilter !== 'all') {
            $schedulesQuery->where('service_id', (int) $serviceFilter);
        }

        $schedules = $schedulesQuery->get()->map(function (ServiceSchedule $schedule) use ($user): array {
            return [
                ...$schedule->toArray(),
                'can_manage' => $user->isAdmin(),
            ];
        });

        $approvedRequests = ServiceRequest::query()
            ->with(['service:id,code,name,type,status,location', 'client:id,name,rank,unit'])
            ->whereIn('status', ['approved', 'dispatched', 'in_use', 'returned'])
            ->where('requested_end_at', '>=', $rangeStart)
            ->where('requested_start_at', '<=', $rangeEnd)
            ->when(! $user->isAdmin(), fn ($q) => $q->where('client_id', $user->id))
            ->when($serviceFilter !== '' && $serviceFilter !== 'all', fn ($q) => $q->where('service_id', (int) $serviceFilter))
            ->orderBy('requested_start_at')
            ->get();

        $services = Service::query()
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'type', 'status', 'location', 'user_id'])
            ->map(function (Service $service) use ($user): array {
                return [
                    ...$service->toArray(),
                    'can_manage' => $user->isAdmin(),
                ];
            });

        $users = $user->isAdmin()
            ? User::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'rank', 'unit'])
            : collect();

        return Inertia::render('calendar/index', [
            'isAdmin' => $user->isAdmin(),
            'month' => $anchor->format('Y-m'),
            'monthLabel' => $anchor->format('F Y'),
            'schedules' => $schedules,
            'approvedRequests' => $approvedRequests,
            'services' => $services,
            'users' => $users,
            'filters' => [
                'type' => $typeFilter !== '' ? $typeFilter : 'all',
                'service_id' => $serviceFilter !== '' ? $serviceFilter : 'all',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'schedule_type' => ['required', Rule::in(['dispatch', 'maintenance'])],
            'title' => ['required', 'string', 'max:160'],
            'status' => ['required', Rule::in(['scheduled', 'in_progress'])],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'assigned_to_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_to_name' => ['nullable', 'string', 'max:140'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        /** @var Service $service */
        $service = Service::query()->with('owner')->findOrFail($validated['service_id']);

        $assignedUser = null;
        $assignedName = $validated['assigned_to_name'] ?? null;
        if (! empty($validated['assigned_to_user_id'])) {
            $assignedUser = User::query()->find($validated['assigned_to_user_id']);
            if ($assignedUser !== null && empty($assignedName)) {
                $assignedName = trim(($assignedUser->rank ? $assignedUser->rank.' ' : '').$assignedUser->name);
            }
        }

        $schedule = ServiceSchedule::create([
            'service_id' => $service->id,
            'user_id' => $user->id,
            'assigned_to_user_id' => $assignedUser?->id,
            'assigned_to_name' => $assignedName,
            'schedule_type' => $validated['schedule_type'],
            'title' => $validated['title'],
            'status' => $validated['status'],
            'start_at' => $validated['start_at'],
            'end_at' => $validated['end_at'],
            'notes' => $validated['notes'] ?? null,
        ]);

        if ($schedule->status === 'in_progress') {
            $targetStatus = $schedule->schedule_type === 'maintenance'
                ? ServiceStatus::UnderMaintenance->value
                : ServiceStatus::InUse->value;
            if ($service->status !== $targetStatus) {
                $previous = $service->status;
                $service->update(['status' => $targetStatus]);
                ServiceStatusLog::create([
                    'service_id' => $service->id,
                    'changed_by' => $user->id,
                    'previous_status' => $previous,
                    'new_status' => $targetStatus,
                    'notes' => ucfirst($schedule->schedule_type)." started: {$schedule->title}",
                ]);
            }
        }

        $this->notifier->notifyAdminsAndRecipients(
            [$service->owner, $assignedUser],
            ucfirst($schedule->schedule_type)." Scheduled: {$service->name}",
            "{$schedule->title} ({$service->code}) from {$schedule->start_at->format('M j, H:i')} to {$schedule->end_at->format('M j, H:i')}.",
            'schedule_created',
            $schedule->schedule_type === 'maintenance' ? 'warning' : 'info',
            route('calendar.index', ['month' => $schedule->start_at->format('Y-m')]),
            ['service_id' => $service->id, 'schedule_id' => $schedule->id],
            $user->id,
        );

        return back()->with('success', ucfirst($schedule->schedule_type).' schedule created.');
    }

    public function update(Request $request, ServiceSchedule $schedule): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);
        $schedule->load('service.owner');
        $service = $schedule->service;
        abort_if($service === null, 404);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['scheduled', 'in_progress', 'completed', 'cancelled'])],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $previousScheduleStatus = $schedule->status;
        $newScheduleStatus = $validated['status'];

        $schedule->update([
            'status' => $newScheduleStatus,
            'returned_at' => $newScheduleStatus === 'completed' ? now() : $schedule->returned_at,
            'notes' => $validated['notes'] ?? $schedule->notes,
        ]);

        if ($previousScheduleStatus !== $newScheduleStatus) {
            $previousServiceStatus = $service->status;
            $nextServiceStatus = match ($newScheduleStatus) {
                'in_progress' => $schedule->schedule_type === 'maintenance'
                    ? ServiceStatus::UnderMaintenance->value
                    : ServiceStatus::InUse->value,
                'completed', 'cancelled' => in_array($service->status, [ServiceStatus::InUse->value, ServiceStatus::UnderMaintenance->value], true)
                    ? ServiceStatus::Active->value
                    : $service->status,
                default => $service->status,
            };

            if ($nextServiceStatus !== $previousServiceStatus) {
                $service->update(['status' => $nextServiceStatus]);
                ServiceStatusLog::create([
                    'service_id' => $service->id,
                    'changed_by' => $user->id,
                    'previous_status' => $previousServiceStatus,
                    'new_status' => $nextServiceStatus,
                    'notes' => ucfirst($schedule->schedule_type)." {$newScheduleStatus}: {$schedule->title}",
                ]);
            }

            $this->notifier->notifyAdminsAndRecipients(
                [$service->owner, $schedule->assignedUser],
                ucfirst($schedule->schedule_type)." {$newScheduleStatus}: {$service->name}",
                "Schedule '{$schedule->title}' is now {$newScheduleStatus}.",
                'schedule_updated',
                $newScheduleStatus === 'completed' ? 'success' : 'info',
                route('services.show', $service),
                ['service_id' => $service->id, 'schedule_id' => $schedule->id],
                $user->id,
            );
        }

        return back()->with('success', 'Schedule updated.');
    }

    public function destroy(Request $request, ServiceSchedule $schedule): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $schedule->delete();

        return back()->with('success', 'Schedule deleted.');
    }
}
