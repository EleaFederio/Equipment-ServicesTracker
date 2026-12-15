<?php

namespace Database\Seeders;

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Enums\UserRole;
use App\Models\MilitaryIntegration;
use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Models\ServiceRequest;
use App\Models\ServiceSchedule;
use App\Models\ServiceStatusLog;
use App\Models\User;
use App\Notifications\ServiceMonitoringAlert;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@services-monitoring.mil'],
            [
                'name' => 'Eleazar Federio',
                'role' => UserRole::Admin->value,
                'is_active' => true,
                'rank' => 'MAJ',
                'unit' => 'Joint Operations Command',
                'phone' => '+1 555-0101',
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
            ],
        );

        $client = User::query()->firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test Client Operator',
                'role' => UserRole::Client->value,
                'is_active' => true,
                'rank' => 'CPT',
                'unit' => '1st Armored Division',
                'phone' => '+1 555-0142',
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
            ],
        );

        $clientTwo = User::query()->firstOrCreate(
            ['email' => 'bravo@services-monitoring.mil'],
            [
                'name' => 'Elena Vance',
                'role' => UserRole::Client->value,
                'is_active' => true,
                'rank' => 'SGT',
                'unit' => 'Signal & Recon Corps',
                'phone' => '+1 555-0188',
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
            ],
        );

        if (Service::query()->count() > 0) {
            return;
        }

        $seedServices = [
            [
                'user_id' => $admin->id,
                'code' => 'SRV-VEH-01',
                'name' => 'HMMWV M1151 Armored Tactical Vehicle',
                'type' => ServiceType::Vehicle->value,
                'status' => ServiceStatus::Active->value,
                'location' => 'Motor Pool Alpha',
                'serial_number' => 'MV-994021-A',
                'description' => 'Up-armored tactical utility vehicle equipped with turret ring and dual-band comms mount.',
            ],
            [
                'user_id' => $client->id,
                'code' => 'SRV-VEH-02',
                'name' => 'Oshkosh JLTV Heavy Carrier',
                'type' => ServiceType::Vehicle->value,
                'status' => ServiceStatus::InUse->value,
                'location' => 'Forward Operating Base Delta',
                'serial_number' => 'MV-881203-B',
                'description' => 'Joint Light Tactical Vehicle currently deployed on Sector 7 supply convoy.',
            ],
            [
                'user_id' => $admin->id,
                'code' => 'SRV-FAC-01',
                'name' => 'Firing Range Bravo (600m Qualification)',
                'type' => ServiceType::Facility->value,
                'status' => ServiceStatus::Active->value,
                'location' => 'Training Sector Bravo',
                'serial_number' => 'FAC-RNG-02',
                'description' => 'Automated 24-lane pop-up target qualification range with ballistic berm and control tower.',
            ],
            [
                'user_id' => $admin->id,
                'code' => 'SRV-EQP-01',
                'name' => 'AN/PRC-152 Multiband Tactical Radio Kit',
                'type' => ServiceType::Equipment->value,
                'status' => ServiceStatus::UnderMaintenance->value,
                'location' => 'Communications Hub Echo',
                'serial_number' => 'EQ-PRC-4410',
                'description' => 'Encrypted VHF/UHF handheld tactical radio set undergoing firmware & battery calibration.',
            ],
            [
                'user_id' => $admin->id,
                'code' => 'SRV-WPN-01',
                'name' => 'M240B 7.62mm Medium Machine Gun System',
                'type' => ServiceType::Weapon->value,
                'status' => ServiceStatus::Damaged->value,
                'location' => 'Armory Sector 4',
                'serial_number' => 'WP-240B-771',
                'description' => 'Gas regulator assembly flagged during post-exercise inspection; awaiting ordnance repair.',
            ],
            [
                'user_id' => $client->id,
                'code' => 'SRV-PER-01',
                'name' => '2nd Recon Combat Engineering Detachment',
                'type' => ServiceType::Personnel->value,
                'status' => ServiceStatus::Active->value,
                'location' => 'Barracks Charlie',
                'serial_number' => 'UNIT-ENG-02',
                'description' => '12-person combat engineering and route clearance support team on standby.',
            ],
            [
                'user_id' => $admin->id,
                'code' => 'SRV-EQP-02',
                'name' => 'RQ-11B Raven Portable Recon Drone',
                'type' => ServiceType::Equipment->value,
                'status' => ServiceStatus::Lost->value,
                'location' => 'Forward Operating Base Delta',
                'serial_number' => 'UAV-11B-09',
                'description' => 'Lost telemetry lock during high-wind ridge reconnaissance; recovery search active.',
            ],
            [
                'user_id' => $admin->id,
                'code' => 'SRV-VEH-03',
                'name' => 'M939 5-Ton Cargo Truck (Legacy)',
                'type' => ServiceType::Vehicle->value,
                'status' => ServiceStatus::Decommissioned->value,
                'location' => 'Depot Charlie',
                'serial_number' => 'MV-5T-0081',
                'description' => 'Retired from active convoy rotation pending surplus disposal.',
            ],
            [
                'user_id' => $clientTwo->id,
                'code' => 'SRV-FAC-02',
                'name' => 'Mobile Field Trauma Aid Station',
                'type' => ServiceType::Facility->value,
                'status' => ServiceStatus::Inactive->value,
                'location' => 'Depot Charlie',
                'serial_number' => 'MED-MOD-04',
                'description' => 'Rapid-deploy climate-controlled medical triage shelter stored in reserve.',
            ],
        ];

        $created = [];
        foreach ($seedServices as $item) {
            $service = Service::create($item);
            $created[$service->code] = $service;

            ServiceStatusLog::create([
                'service_id' => $service->id,
                'changed_by' => $admin->id,
                'previous_status' => null,
                'new_status' => $service->status,
                'notes' => 'Initial operational baseline registered.',
            ]);
        }

        // Schedules
        ServiceSchedule::create([
            'service_id' => $created['SRV-EQP-01']->id,
            'user_id' => $admin->id,
            'assigned_to_user_id' => $clientTwo->id,
            'assigned_to_name' => 'Signal Maintenance Crew',
            'schedule_type' => 'maintenance',
            'title' => 'Crypto Key & Battery Calibration',
            'status' => 'in_progress',
            'start_at' => now()->subHours(4),
            'end_at' => now()->addDays(2),
            'notes' => 'Scheduled preventive calibration window.',
        ]);

        ServiceSchedule::create([
            'service_id' => $created['SRV-FAC-01']->id,
            'user_id' => $admin->id,
            'assigned_to_user_id' => $client->id,
            'assigned_to_name' => '1st Armored Division',
            'schedule_type' => 'dispatch',
            'title' => 'Battalion Rifle Qualification Block',
            'status' => 'scheduled',
            'start_at' => now()->addDays(2)->setTime(7, 0),
            'end_at' => now()->addDays(2)->setTime(16, 0),
            'notes' => 'Range safety officer assigned.',
        ]);

        // Service Requests (active borrow + completed return + pending)
        ServiceRequest::create([
            'request_number' => 'REQ-2026-0001',
            'service_id' => $created['SRV-VEH-02']->id,
            'client_id' => $client->id,
            'approved_by' => $admin->id,
            'purpose' => 'Sector 7 Tactical Resupply Convoy',
            'priority' => 'high',
            'status' => 'in_use',
            'requested_start_at' => now()->subDay(),
            'requested_end_at' => now()->addDays(2),
            'dispatched_at' => now()->subHours(20),
            'documentation_notes' => 'Convoy manifest #44B verified.',
            'admin_notes' => 'Dispatched from Motor Pool Alpha with full fuel load.',
        ]);

        $completedReq = ServiceRequest::create([
            'request_number' => 'REQ-2026-0002',
            'service_id' => $created['SRV-VEH-01']->id,
            'client_id' => $clientTwo->id,
            'approved_by' => $admin->id,
            'purpose' => 'Perimeter Recon Patrol',
            'priority' => 'normal',
            'status' => 'completed',
            'requested_start_at' => now()->subDays(5),
            'requested_end_at' => now()->subDays(4),
            'dispatched_at' => now()->subDays(5),
            'returned_at' => now()->subDays(4),
            'return_condition' => 'Good - Operational',
            'documentation_notes' => 'Patrol log uploaded.',
            'admin_notes' => 'Returned on time with zero defects.',
        ]);

        ServiceRequest::create([
            'request_number' => 'REQ-2026-0003',
            'service_id' => $created['SRV-PER-01']->id,
            'client_id' => $client->id,
            'purpose' => 'Bridge Inspection & Route Clearance',
            'priority' => 'urgent',
            'status' => 'pending',
            'requested_start_at' => now()->addDay(),
            'requested_end_at' => now()->addDays(3),
            'documentation_notes' => 'Requires 12-person detachment with minesweeping kit.',
        ]);

        // Feedback & Issue Reports
        ServiceFeedback::create([
            'service_id' => $created['SRV-VEH-01']->id,
            'service_request_id' => $completedReq->id,
            'user_id' => $clientTwo->id,
            'kind' => 'feedback',
            'severity' => 'low',
            'rating' => 5,
            'subject' => 'Reliable turret and suspension performance',
            'message' => 'Vehicle performed cleanly over rough terrain with zero comms dropouts.',
            'status' => 'resolved',
            'resolved_by' => $admin->id,
            'resolved_at' => now()->subDays(3),
            'resolution_notes' => 'Logged positive readiness feedback.',
        ]);

        ServiceFeedback::create([
            'service_id' => $created['SRV-WPN-01']->id,
            'user_id' => $client->id,
            'kind' => 'issue',
            'severity' => 'high',
            'subject' => 'Gas regulator binding after 400 rounds',
            'message' => 'Gas cylinder regulator seized during sustained fire qualification. Needs armory inspection.',
            'status' => 'open',
        ]);

        // External Military Integration
        $sampleKey = 'mil_demo_nato_stanag_sync_key_2026';
        MilitaryIntegration::create([
            'name' => 'Defense Logistics Command Feed',
            'system_code' => 'DEF-LOG-01',
            'protocol' => 'REST_JSON',
            'endpoint_url' => null,
            'api_key_hash' => hash('sha256', $sampleKey),
            'api_key_preview' => substr($sampleKey, 0, 8).'...'.substr($sampleKey, -4),
            'is_enabled' => true,
            'last_synced_at' => now()->subMinutes(15),
            'last_sync_status' => 'success',
            'last_sync_message' => 'Inbound telemetry link healthy.',
            'created_by' => $admin->id,
        ]);

        // Initial real-time alert notifications
        $admin->notify(new ServiceMonitoringAlert(
            title: 'Critical Status Alert: RQ-11B Raven Lost',
            message: 'SRV-EQP-02 marked as Lost at Forward Operating Base Delta.',
            category: 'status_change',
            severity: 'critical',
            actionUrl: '/services/'.$created['SRV-EQP-02']->id,
        ));

        $client->notify(new ServiceMonitoringAlert(
            title: 'Request Dispatched: REQ-2026-0001',
            message: 'Oshkosh JLTV Heavy Carrier (SRV-VEH-02) is currently In Use for your convoy.',
            category: 'request_updated',
            severity: 'info',
            actionUrl: '/service-requests',
        ));
    }
}
