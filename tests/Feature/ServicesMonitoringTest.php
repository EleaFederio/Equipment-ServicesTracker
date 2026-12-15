<?php

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Models\MilitaryIntegration;
use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Models\ServiceRequest;
use App\Models\ServiceSchedule;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('admins can manage services while clients can only browse them', function () {
    Storage::fake('public');

    $admin = User::factory()->admin()->create();
    $owner = User::factory()->create();

    $this->actingAs($admin);

    $response = $this->post(route('services.store'), [
        'name' => 'HMMWV Tactical Carrier',
        'type' => ServiceType::Vehicle->value,
        'status' => ServiceStatus::Active->value,
        'location' => 'Motor Pool Alpha',
        'serial_number' => 'MV-1001',
        'description' => 'Armored mobility platform',
        'owner_id' => $owner->id,
        'picture' => UploadedFile::fake()->image('hmmwv.jpg', 640, 480),
    ]);

    $service = Service::query()->where('name', 'HMMWV Tactical Carrier')->firstOrFail();
    $response->assertRedirect(route('services.show', $service));
    expect($service->picture_path)->not->toBeNull();
    Storage::disk('public')->assertExists($service->picture_path);

    // Filtering by type, status, location, search
    $this->get(route('services.index', [
        'type' => ServiceType::Vehicle->value,
        'status' => ServiceStatus::Active->value,
        'location' => 'Motor Pool Alpha',
        'search' => 'HMMWV',
    ]))->assertOk();

    // Status changes are available to administrators only.
    $this->patch(route('services.status', $service), [
        'status' => ServiceStatus::Damaged->value,
        'notes' => 'Front axle damage during exercise',
    ])->assertRedirect();

    expect($service->fresh()->status)->toBe(ServiceStatus::Damaged->value);
    expect($service->statusLogs()->count())->toBe(2);

    $this->actingAs($owner)
        ->get(route('services.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('services/index')
            ->where('isAdmin', false)
            ->where('services.0.can_manage', false),
        );

    $this->post(route('services.store'), [
        'name' => 'Unauthorized Service',
        'type' => ServiceType::Vehicle->value,
        'status' => ServiceStatus::Active->value,
        'location' => 'Motor Pool Alpha',
    ])->assertForbidden();

    $unavailableService = Service::factory()->create([
        'user_id' => $admin->id,
        'status' => ServiceStatus::Lost->value,
    ]);
    $this->post(route('requests.store'), [
        'service_id' => $unavailableService->id,
        'purpose' => 'Unavailable service request',
        'priority' => 'normal',
        'requested_start_at' => now()->addHour()->toDateTimeString(),
        'requested_end_at' => now()->addHours(4)->toDateTimeString(),
    ])->assertForbidden();

    $this->patch(route('services.status', $service), [
        'status' => ServiceStatus::Active->value,
    ])->assertForbidden();

    $this->patch(route('services.update', $service), [
        'name' => 'Hacked',
        'type' => ServiceType::Vehicle->value,
        'status' => ServiceStatus::Active->value,
        'location' => 'Motor Pool Alpha',
    ])->assertForbidden();

    $this->delete(route('services.destroy', $service))->assertForbidden();

    $this->get(route('reports.index'))->assertForbidden();
    $this->get(route('feedback.index'))->assertForbidden();

    // Administrators can manage services owned by clients.
    $this->actingAs($admin);
    $this->patch(route('services.status', $service), [
        'status' => ServiceStatus::Active->value,
        'notes' => 'Repaired by ordnance team',
    ])->assertRedirect();
    expect($service->fresh()->status)->toBe(ServiceStatus::Active->value);

    $this->delete(route('services.destroy', $service))
        ->assertRedirect(route('services.index'));
    expect(Service::query()->find($service->id))->toBeNull();
});

test('clients can request services and view only their own request statuses', function () {
    $admin = User::factory()->admin()->create();
    $client = User::factory()->create();
    $otherClient = User::factory()->create();
    $service = Service::factory()->create([
        'user_id' => $admin->id,
        'status' => ServiceStatus::Active->value,
    ]);

    $this->actingAs($client);

    $this->post(route('requests.store'), [
        'service_id' => $service->id,
        'purpose' => 'Night Recon Support',
        'priority' => 'high',
        'requested_start_at' => now()->addHour()->toDateTimeString(),
        'requested_end_at' => now()->addHours(8)->toDateTimeString(),
        'documentation_notes' => 'Mission order #42',
    ])->assertRedirect();

    $req = ServiceRequest::query()->where('client_id', $client->id)->firstOrFail();
    expect($req->status)->toBe('pending');
    // Client got confirmation notification, admin got alert
    expect($client->fresh()->unreadNotifications()->count())->toBe(1);
    expect($admin->fresh()->unreadNotifications()->count())->toBe(1);

    $this->actingAs($otherClient)->post(route('requests.store'), [
        'service_id' => $service->id,
        'purpose' => 'Other client request',
        'priority' => 'normal',
        'requested_start_at' => now()->addHour()->toDateTimeString(),
        'requested_end_at' => now()->addHours(4)->toDateTimeString(),
    ])->assertRedirect();

    $this->actingAs($client)
        ->get(route('requests.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('requests/index')
            ->where('canCreate', false)
            ->has('requests', 1)
            ->where('requests.0.id', $req->id),
        );

    $this->get(route('services.show', $service))
        ->assertInertia(fn (Assert $page) => $page
            ->component('services/show')
            ->where('service.can_manage', false)
            ->has('service.requests', 1)
            ->where('service.requests.0.id', $req->id)
            ->missing('service.feedbacks'),
        );

    $this->patch(route('requests.status', $req), ['status' => 'cancelled'])->assertForbidden();
    $this->get(route('feedback.index'))->assertForbidden();
    $this->post(route('feedback.store'), [
        'service_id' => $service->id,
        'kind' => 'issue',
        'severity' => 'high',
        'subject' => 'Unauthorized issue',
        'message' => 'Clients cannot submit this endpoint.',
    ])->assertForbidden();

    // Admin approves -> dispatches -> records return -> completes
    $this->actingAs($admin);
    $this->patch(route('requests.status', $req), ['status' => 'approved'])->assertRedirect();
    $this->patch(route('requests.status', $req), ['status' => 'dispatched'])->assertRedirect();

    expect($service->fresh()->status)->toBe(ServiceStatus::InUse->value);
    expect($req->fresh()->dispatched_at)->not->toBeNull();

    $this->actingAs($client)
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('isAdmin', false)
            ->has('activeBorrows', 1)
            ->where('activeBorrows.0.id', $req->id)
            ->has('recentRequests', 1)
            ->where('recentRequests.0.id', $req->id),
        );

    $this->actingAs($client)
        ->get(route('calendar.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('calendar/index')
            ->has('approvedRequests', 1)
            ->where('approvedRequests.0.id', $req->id),
        );

    $this->actingAs($admin);
    $this->patch(route('requests.status', $req), [
        'status' => 'returned',
        'return_condition' => 'Good - Operational',
        'admin_notes' => 'Returned with full fuel.',
    ])->assertRedirect();

    expect($req->fresh()->returned_at)->not->toBeNull();
    expect($req->fresh()->return_condition)->toBe('Good - Operational');
    expect($service->fresh()->status)->toBe(ServiceStatus::Active->value);

    // Administrators can record and resolve feedback/issues.
    $this->post(route('feedback.store'), [
        'service_id' => $service->id,
        'service_request_id' => $req->id,
        'kind' => 'issue',
        'severity' => 'high',
        'subject' => 'Radio antenna loose',
        'message' => 'Needs tightening before next dispatch.',
    ])->assertRedirect();

    $feedback = ServiceFeedback::query()->where('service_id', $service->id)->firstOrFail();
    expect($feedback->status)->toBe('open');

    // Admin resolves issue
    $this->actingAs($admin);
    $this->patch(route('feedback.resolve', $feedback), [
        'status' => 'resolved',
        'resolution_notes' => 'Tightened and tested.',
    ])->assertRedirect();

    expect($feedback->fresh()->status)->toBe('resolved');
});

test('calendar schedules for dispatch and maintenance sync service availability', function () {
    $admin = User::factory()->admin()->create();
    $service = Service::factory()->create([
        'user_id' => $admin->id,
        'status' => ServiceStatus::Active->value,
    ]);

    $this->actingAs($admin);

    $this->get(route('calendar.index'))->assertOk();

    $this->post(route('schedules.store'), [
        'service_id' => $service->id,
        'schedule_type' => 'maintenance',
        'title' => 'Engine & Hydraulic PMCS',
        'status' => 'in_progress',
        'start_at' => now()->toDateTimeString(),
        'end_at' => now()->addHours(4)->toDateTimeString(),
        'assigned_to_name' => 'Ordnance Maintenance Platoon',
    ])->assertRedirect();

    $schedule = ServiceSchedule::query()->where('service_id', $service->id)->firstOrFail();
    expect($service->fresh()->status)->toBe(ServiceStatus::UnderMaintenance->value);

    $this->patch(route('schedules.update', $schedule), [
        'status' => 'completed',
    ])->assertRedirect();

    expect($schedule->fresh()->returned_at)->not->toBeNull();
    expect($service->fresh()->status)->toBe(ServiceStatus::Active->value);

    $client = User::factory()->create();
    $this->actingAs($client)
        ->get(route('calendar.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('calendar/index')
            ->where('schedules.0.can_manage', false)
            ->where('services.0.can_manage', false)
            ->where('users', []),
        );

    $this->post(route('schedules.store'), [
        'service_id' => $service->id,
        'schedule_type' => 'dispatch',
        'title' => 'Unauthorized dispatch',
        'status' => 'scheduled',
        'start_at' => now()->toDateTimeString(),
        'end_at' => now()->addHours(2)->toDateTimeString(),
    ])->assertForbidden();

    $this->patch(route('schedules.update', $schedule), ['status' => 'cancelled'])->assertForbidden();
    $this->delete(route('schedules.destroy', $schedule))->assertForbidden();
});

test('reports page and csv and pdf exports work properly', function () {
    $client = User::factory()->create();
    $admin = User::factory()->admin()->create();
    Service::factory()->count(3)->create(['user_id' => $admin->id]);

    $this->actingAs($client);
    $this->get(route('reports.index'))->assertForbidden();
    $this->get(route('reports.export.csv'))->assertForbidden();
    $this->get(route('reports.export.pdf'))->assertForbidden();

    $this->actingAs($admin);
    $this->get(route('reports.index'))->assertOk();

    $csvResponse = $this->get(route('reports.export.csv'));
    $csvResponse->assertOk();
    expect($csvResponse->headers->get('content-type'))->toContain('text/csv');

    $pdfResponse = $this->get(route('reports.export.pdf'));
    $pdfResponse->assertOk();
    expect($pdfResponse->headers->get('content-type'))->toContain('application/pdf');
    expect($pdfResponse->getContent())->toStartWith('%PDF-1.4');
});

test('administrators can manage client accounts, suspend access, and configure military integrations api', function () {
    $admin = User::factory()->admin()->create();
    $client = User::factory()->create(['is_active' => true]);
    $service = Service::factory()->create([
        'user_id' => $admin->id,
        'code' => 'SRV-INT-99',
        'status' => ServiceStatus::Active->value,
    ]);

    // Non-admin cannot access user management or integrations
    $this->actingAs($client);
    $this->get(route('users.index'))->assertForbidden();
    $this->get(route('integrations.index'))->assertForbidden();

    // Admin suspends client access
    $this->actingAs($admin);
    $this->patch(route('users.update', $client), [
        'name' => $client->name,
        'role' => 'client',
        'is_active' => false,
        'unit' => '1st Armored',
        'rank' => 'CPT',
    ])->assertRedirect();

    expect($client->fresh()->is_active)->toBeFalse();

    // Suspended client is logged out and blocked
    $this->actingAs($client->fresh());
    $this->get(route('dashboard'))->assertRedirect(route('login'));

    // Admin creates an integration and tests API endpoints
    $this->actingAs($admin);
    $this->post(route('integrations.store'), [
        'name' => 'Allied Telemetry Hub',
        'system_code' => 'ALLY-TEL-01',
        'protocol' => 'REST_JSON',
    ])->assertRedirect();

    $integration = MilitaryIntegration::query()->where('system_code', 'ALLY-TEL-01')->firstOrFail();
    $rawKey = 'mil_test_integration_key_123456';
    $integration->update(['api_key_hash' => hash('sha256', $rawKey)]);

    $this->getJson('/api/v1/services', ['X-Integration-Key' => $rawKey])
        ->assertOk()
        ->assertJsonPath('integration', 'ALLY-TEL-01');

    $this->postJson("/api/v1/services/{$service->code}/status", [
        'status' => ServiceStatus::UnderMaintenance->value,
        'notes' => 'Automated diagnostic fault code P0420',
    ], ['X-Integration-Key' => $rawKey])
        ->assertOk()
        ->assertJsonPath('service.status', ServiceStatus::UnderMaintenance->value);

    expect($service->fresh()->status)->toBe(ServiceStatus::UnderMaintenance->value);
});
