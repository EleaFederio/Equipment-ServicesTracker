<?php

namespace App\Http\Controllers\Api;

use App\Enums\ServiceStatus;
use App\Http\Controllers\Controller;
use App\Models\MilitaryIntegration;
use App\Models\Service;
use App\Models\ServiceStatusLog;
use App\Services\MonitoringNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MilitaryIntegrationApiController extends Controller
{
    public function __construct(private readonly MonitoringNotifier $notifier) {}

    public function services(Request $request): JsonResponse
    {
        $integration = $this->authenticateIntegration($request);

        $services = Service::query()
            ->when($request->filled('type'), fn ($q) => $q->where('type', (string) $request->string('type')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', (string) $request->string('status')))
            ->when($request->filled('location'), fn ($q) => $q->where('location', (string) $request->string('location')))
            ->orderBy('code')
            ->get(['id', 'code', 'name', 'type', 'status', 'location', 'serial_number', 'created_at', 'updated_at']);

        $integration->update([
            'last_synced_at' => now(),
            'last_sync_status' => 'success',
            'last_sync_message' => "External pull of {$services->count()} services.",
        ]);

        return response()->json([
            'system' => config('app.name'),
            'version' => config('app.version'),
            'integration' => $integration->system_code,
            'count' => $services->count(),
            'data' => $services,
        ]);
    }

    public function updateStatus(Request $request, string $code): JsonResponse
    {
        $integration = $this->authenticateIntegration($request);

        $validated = $request->validate([
            'status' => ['required', Rule::in(ServiceStatus::values())],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        /** @var Service $service */
        $service = Service::query()->with('owner')->where('code', $code)->firstOrFail();

        $previousStatus = $service->status;
        if ($previousStatus !== $validated['status']) {
            $service->update(['status' => $validated['status']]);

            ServiceStatusLog::create([
                'service_id' => $service->id,
                'changed_by' => null,
                'previous_status' => $previousStatus,
                'new_status' => $service->status,
                'notes' => ($validated['notes'] ?? 'Telemetry status update')." [via {$integration->system_code}]",
            ]);

            $this->notifier->notifyAdminsAndRecipients(
                [$service->owner],
                "External Telemetry Alert: {$service->name}",
                "{$integration->name} updated {$service->code} from {$previousStatus} to {$service->status}.",
                'integration',
                in_array($service->status, [ServiceStatus::Damaged->value, ServiceStatus::Lost->value], true) ? 'critical' : 'info',
                route('services.show', $service),
                ['service_id' => $service->id, 'integration' => $integration->system_code],
            );
        }

        $integration->update([
            'last_synced_at' => now(),
            'last_sync_status' => 'success',
            'last_sync_message' => "Updated {$service->code} to {$service->status}.",
        ]);

        return response()->json([
            'ok' => true,
            'service' => $service->only(['id', 'code', 'name', 'status', 'updated_at']),
        ]);
    }

    private function authenticateIntegration(Request $request): MilitaryIntegration
    {
        $providedKey = (string) $request->header('X-Integration-Key', '');
        abort_if($providedKey === '', 401, 'Missing X-Integration-Key header.');

        $hash = hash('sha256', $providedKey);
        $integration = MilitaryIntegration::query()
            ->where('api_key_hash', $hash)
            ->where('is_enabled', true)
            ->first();

        abort_if($integration === null, 403, 'Invalid or disabled integration key.');

        return $integration;
    }
}
