<?php

namespace App\Http\Controllers;

use App\Enums\ServiceStatus;
use App\Models\Service;
use App\Models\ServiceRequest;
use App\Models\ServiceStatusLog;
use App\Services\MonitoringNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceRequestController extends Controller
{
    public function __construct(private readonly MonitoringNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $statusFilter = trim((string) $request->string('status', 'all'));
        $search = trim((string) $request->string('search'));

        $query = ServiceRequest::query()
            ->with([
                'service:id,code,name,type,status,location,user_id,picture_path',
                'client:id,name,email,rank,unit,phone',
                'approver:id,name,rank',
            ]);

        if ($user->isAdmin()) {
            $query->withCount('feedbacks');
        }

        if (! $user->isAdmin()) {
            $query->where('client_id', $user->id);
        }

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            $query->where('status', $statusFilter);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('request_number', 'like', "%{$search}%")
                    ->orWhere('purpose', 'like', "%{$search}%")
                    ->orWhereHas('service', fn ($sq) => $sq->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%"))
                    ->orWhereHas('client', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            });
        }

        $requests = $query->latest()->get()->map(function (ServiceRequest $serviceRequest) use ($user): array {
            $canProcess = $user->isAdmin();

            return [
                ...$serviceRequest->toArray(),
                'can_process' => $canProcess,
                'can_cancel' => false,
            ];
        });

        $availableServices = $user->isAdmin()
            ? Service::query()
                ->whereNotIn('status', [ServiceStatus::Decommissioned->value, ServiceStatus::Lost->value])
                ->orderBy('name')
                ->get(['id', 'code', 'name', 'type', 'status', 'location'])
            : collect();

        return Inertia::render('requests/index', [
            'requests' => $requests,
            'services' => $availableServices,
            'canCreate' => $user->isAdmin(),
            'filters' => [
                'status' => $statusFilter !== '' ? $statusFilter : 'all',
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'purpose' => ['required', 'string', 'max:255'],
            'priority' => ['required', Rule::in(['low', 'normal', 'high', 'urgent'])],
            'requested_start_at' => ['required', 'date'],
            'requested_end_at' => ['required', 'date', 'after:requested_start_at'],
            'documentation_notes' => ['nullable', 'string', 'max:3000'],
            'attachment' => ['nullable', 'file', 'max:5120'],
        ]);

        /** @var Service $service */
        $service = Service::query()->with('owner')->findOrFail($validated['service_id']);
        abort_unless(
            $user->isAdmin() || ! in_array($service->status, [ServiceStatus::Decommissioned->value, ServiceStatus::Lost->value], true),
            403,
        );

        $attachmentPath = null;
        if ($request->hasFile('attachment')) {
            $attachmentPath = $request->file('attachment')?->store('request-docs', 'public');
        }

        $serviceRequest = ServiceRequest::create([
            'service_id' => $service->id,
            'client_id' => $user->id,
            'purpose' => $validated['purpose'],
            'priority' => $validated['priority'],
            'status' => 'pending',
            'requested_start_at' => $validated['requested_start_at'],
            'requested_end_at' => $validated['requested_end_at'],
            'documentation_notes' => $validated['documentation_notes'] ?? null,
            'attachment_path' => $attachmentPath,
        ]);

        // Confirmation notification for the client
        $this->notifier->notifyUser(
            $user,
            "Request Confirmed: {$serviceRequest->request_number}",
            "Your request for {$service->name} ({$service->code}) has been submitted and is awaiting approval.",
            'request_submitted',
            'success',
            route('requests.index'),
            ['service_request_id' => $serviceRequest->id, 'service_id' => $service->id],
        );

        // Alert admins & service owner
        $this->notifier->notifyAdminsAndRecipients(
            [$service->owner],
            "New Service Request: {$serviceRequest->request_number}",
            "{$user->name} requested {$service->name} ({$service->code}) — Priority: ".strtoupper($serviceRequest->priority).'.',
            'request_submitted',
            $serviceRequest->priority === 'urgent' ? 'warning' : 'info',
            route('requests.index'),
            ['service_request_id' => $serviceRequest->id, 'service_id' => $service->id],
            $user->id,
        );

        return back()->with('success', "Service request {$serviceRequest->request_number} submitted. Confirmation notification sent.");
    }

    public function updateStatus(Request $request, ServiceRequest $serviceRequest): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isAdmin(), 403);

        $serviceRequest->load(['service.owner', 'client']);
        $service = $serviceRequest->service;
        abort_if($service === null, 404);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'dispatched', 'in_use', 'returned', 'completed', 'rejected', 'cancelled'])],
            'return_condition' => ['nullable', 'string', 'max:120'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $newStatus = $validated['status'];

        $updateData = [
            'status' => $newStatus,
            'admin_notes' => $validated['admin_notes'] ?? $serviceRequest->admin_notes,
        ];

        if (in_array($newStatus, ['approved', 'dispatched', 'in_use'], true) && $serviceRequest->approved_by === null) {
            $updateData['approved_by'] = $user->id;
        }

        if (in_array($newStatus, ['dispatched', 'in_use'], true) && $serviceRequest->dispatched_at === null) {
            $updateData['dispatched_at'] = now();
        }

        if (in_array($newStatus, ['returned', 'completed'], true)) {
            $updateData['returned_at'] = $serviceRequest->returned_at ?? now();
            if (! empty($validated['return_condition'])) {
                $updateData['return_condition'] = $validated['return_condition'];
            }
        }

        $serviceRequest->update($updateData);

        // Sync underlying service status
        $previousServiceStatus = $service->status;
        $nextServiceStatus = $previousServiceStatus;
        if (in_array($newStatus, ['dispatched', 'in_use'], true)) {
            $nextServiceStatus = ServiceStatus::InUse->value;
        } elseif (in_array($newStatus, ['returned', 'completed'], true)) {
            $condition = strtolower((string) ($validated['return_condition'] ?? ''));
            $nextServiceStatus = str_contains($condition, 'damag')
                ? ServiceStatus::Damaged->value
                : ServiceStatus::Active->value;
        }

        if ($nextServiceStatus !== $previousServiceStatus) {
            $service->update(['status' => $nextServiceStatus]);
            ServiceStatusLog::create([
                'service_id' => $service->id,
                'changed_by' => $user->id,
                'previous_status' => $previousServiceStatus,
                'new_status' => $nextServiceStatus,
                'notes' => "Request {$serviceRequest->request_number} marked {$newStatus}".(! empty($validated['return_condition']) ? " (Condition: {$validated['return_condition']})" : ''),
            ]);
        }

        if ($serviceRequest->client !== null && $serviceRequest->client->id !== $user->id) {
            $severity = match ($newStatus) {
                'rejected' => 'warning',
                'approved', 'completed', 'returned' => 'success',
                default => 'info',
            };

            $this->notifier->notifyUser(
                $serviceRequest->client,
                "Request {$serviceRequest->request_number}: ".ucfirst(str_replace('_', ' ', $newStatus)),
                "Your request for {$service->name} ({$service->code}) is now ".str_replace('_', ' ', $newStatus).'.',
                'request_updated',
                $severity,
                route('requests.index'),
                ['service_request_id' => $serviceRequest->id, 'service_id' => $service->id],
            );
        }

        return back()->with('success', "Request {$serviceRequest->request_number} updated to ".str_replace('_', ' ', $newStatus).'.');
    }
}
