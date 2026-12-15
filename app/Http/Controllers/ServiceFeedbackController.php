<?php

namespace App\Http\Controllers;

use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Services\MonitoringNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceFeedbackController extends Controller
{
    public function __construct(private readonly MonitoringNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $kind = trim((string) $request->string('kind', 'all'));
        $status = trim((string) $request->string('status', 'all'));

        $query = ServiceFeedback::query()
            ->with([
                'service:id,code,name,type,status,location,user_id',
                'serviceRequest:id,request_number',
                'user:id,name,rank,unit',
                'resolver:id,name,rank',
            ]);

        if (! $user->isAdmin()) {
            $query->where(function ($q) use ($user): void {
                $q->where('user_id', $user->id)
                    ->orWhereHas('service', fn ($sq) => $sq->where('user_id', $user->id));
            });
        }

        if ($kind !== '' && $kind !== 'all') {
            $query->where('kind', $kind);
        }

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $items = $query->latest()->get()->map(function (ServiceFeedback $feedback) use ($user): array {
            $canResolve = $user->isAdmin()
                || ($feedback->service !== null && $feedback->service->user_id === $user->id);

            return [
                ...$feedback->toArray(),
                'can_resolve' => $canResolve,
            ];
        });

        return Inertia::render('feedback/index', [
            'feedbacks' => $items,
            'services' => Service::query()->orderBy('name')->get(['id', 'code', 'name', 'type', 'location']),
            'filters' => [
                'kind' => $kind !== '' ? $kind : 'all',
                'status' => $status !== '' ? $status : 'all',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'service_request_id' => ['nullable', 'integer', 'exists:service_requests,id'],
            'kind' => ['required', Rule::in(['feedback', 'issue'])],
            'severity' => ['required', Rule::in(['low', 'medium', 'high', 'critical'])],
            'rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'subject' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'max:3000'],
        ]);

        /** @var Service $service */
        $service = Service::query()->with('owner')->findOrFail($validated['service_id']);

        $feedback = ServiceFeedback::create([
            'service_id' => $service->id,
            'service_request_id' => $validated['service_request_id'] ?? null,
            'user_id' => $user->id,
            'kind' => $validated['kind'],
            'severity' => $validated['kind'] === 'issue' ? $validated['severity'] : 'low',
            'rating' => $validated['kind'] === 'feedback' ? ($validated['rating'] ?? 5) : null,
            'subject' => $validated['subject'],
            'message' => $validated['message'],
            'status' => 'open',
        ]);

        $isIssue = $feedback->kind === 'issue';
        $this->notifier->notifyAdminsAndRecipients(
            [$service->owner],
            ($isIssue ? 'Issue Reported' : 'Feedback Received').": {$service->name}",
            "{$user->name}: {$feedback->subject}",
            'issue_reported',
            $isIssue && in_array($feedback->severity, ['high', 'critical'], true) ? 'critical' : ($isIssue ? 'warning' : 'info'),
            route('feedback.index'),
            ['service_id' => $service->id, 'feedback_id' => $feedback->id],
            $user->id,
        );

        return back()->with('success', $isIssue ? 'Issue report submitted.' : 'Feedback submitted.');
    }

    public function resolve(Request $request, ServiceFeedback $feedback): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $feedback->load(['service', 'user']);
        abort_unless(
            $user->isAdmin() || ($feedback->service !== null && $feedback->service->user_id === $user->id),
            403,
        );

        $validated = $request->validate([
            'status' => ['required', Rule::in(['open', 'in_review', 'resolved'])],
            'resolution_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $feedback->update([
            'status' => $validated['status'],
            'resolution_notes' => $validated['resolution_notes'] ?? $feedback->resolution_notes,
            'resolved_by' => $validated['status'] === 'resolved' ? $user->id : $feedback->resolved_by,
            'resolved_at' => $validated['status'] === 'resolved' ? now() : null,
        ]);

        if ($feedback->user !== null && $feedback->user->id !== $user->id) {
            $this->notifier->notifyUser(
                $feedback->user,
                "Report Updated: {$feedback->subject}",
                "Your {$feedback->kind} status is now ".str_replace('_', ' ', $feedback->status).'.',
                'issue_updated',
                $feedback->status === 'resolved' ? 'success' : 'info',
                route('feedback.index'),
                ['feedback_id' => $feedback->id],
            );
        }

        return back()->with('success', 'Report status updated.');
    }
}
