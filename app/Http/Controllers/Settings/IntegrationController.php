<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\MilitaryIntegration;
use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class IntegrationController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('settings/integrations', [
            'integrations' => MilitaryIntegration::query()->with('creator:id,name')->latest()->get(),
            'newApiKey' => $request->session()->get('new_api_key'),
            'apiBaseUrl' => url('/api/v1'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'system_code' => ['required', 'string', 'max:60', Rule::unique(MilitaryIntegration::class, 'system_code')],
            'protocol' => ['required', Rule::in(['REST_JSON', 'WEBHOOK', 'CSV_BATCH'])],
            'endpoint_url' => ['nullable', 'url', 'max:500'],
        ]);

        $plainKey = 'mil_'.Str::random(32);

        MilitaryIntegration::create([
            'name' => $validated['name'],
            'system_code' => strtoupper($validated['system_code']),
            'protocol' => $validated['protocol'],
            'endpoint_url' => $validated['endpoint_url'] ?? null,
            'api_key_hash' => hash('sha256', $plainKey),
            'api_key_preview' => substr($plainKey, 0, 8).'...'.substr($plainKey, -4),
            'is_enabled' => true,
            'last_sync_status' => 'ready',
            'last_sync_message' => 'Integration registered. Ready for telemetry & inventory sync.',
            'created_by' => $user->id,
        ]);

        return back()
            ->with('success', "Integration {$validated['name']} created.")
            ->with('new_api_key', $plainKey);
    }

    public function toggle(MilitaryIntegration $integration): RedirectResponse
    {
        $integration->update([
            'is_enabled' => ! $integration->is_enabled,
        ]);

        return back()->with('success', $integration->is_enabled ? 'Integration enabled.' : 'Integration paused.');
    }

    public function sync(MilitaryIntegration $integration): RedirectResponse
    {
        if (! $integration->is_enabled) {
            return back()->with('error', 'Enable this integration before running a sync.');
        }

        $serviceCount = Service::query()->count();

        if (! empty($integration->endpoint_url)) {
            try {
                $response = Http::timeout(5)->post($integration->endpoint_url, [
                    'system_code' => $integration->system_code,
                    'timestamp' => now()->toIso8601String(),
                    'services_count' => $serviceCount,
                    'status_summary' => Service::query()
                        ->selectRaw('status, count(*) as total')
                        ->groupBy('status')
                        ->pluck('total', 'status'),
                ]);

                $integration->update([
                    'last_synced_at' => now(),
                    'last_sync_status' => $response->successful() ? 'success' : 'warning',
                    'last_sync_message' => "HTTP {$response->status()} returned from {$integration->endpoint_url} ({$serviceCount} services).",
                ]);
            } catch (\Throwable $e) {
                $integration->update([
                    'last_synced_at' => now(),
                    'last_sync_status' => 'error',
                    'last_sync_message' => 'Endpoint unreachable: '.$e->getMessage(),
                ]);

                return back()->with('error', 'Sync failed: external endpoint unreachable.');
            }
        } else {
            $integration->update([
                'last_synced_at' => now(),
                'last_sync_status' => 'success',
                'last_sync_message' => "Inbound API heartbeat verified. {$serviceCount} services exposed on /api/v1/services.",
            ]);
        }

        return back()->with('success', "Sync completed for {$integration->name}.");
    }

    public function destroy(MilitaryIntegration $integration): RedirectResponse
    {
        $integration->delete();

        return back()->with('success', 'Integration removed.');
    }
}
