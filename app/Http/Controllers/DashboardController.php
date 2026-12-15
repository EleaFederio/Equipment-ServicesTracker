<?php

namespace App\Http\Controllers;

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Models\ServiceRequest;
use App\Models\ServiceSchedule;
use App\Models\ServiceStatusLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $isAdmin = $user->isAdmin();

        $totalServices = Service::query()->count();

        $statusCounts = [];
        foreach (ServiceStatus::values() as $status) {
            $statusCounts[$status] = Service::query()->where('status', $status)->count();
        }

        $typeCounts = [];
        foreach (ServiceType::values() as $type) {
            $typeCounts[$type] = Service::query()->where('type', $type)->count();
        }

        $pendingRequestsQuery = ServiceRequest::query()->where('status', 'pending');
        if (! $isAdmin) {
            $pendingRequestsQuery->where('client_id', $user->id);
        }

        $openIssuesCount = $isAdmin
            ? ServiceFeedback::query()
                ->where('kind', 'issue')
                ->whereIn('status', ['open', 'in_review'])
                ->count()
            : 0;

        $activeBorrows = ServiceRequest::query()
            ->with(['service:id,code,name,type,status,location', 'client:id,name,rank,unit'])
            ->whereIn('status', ['approved', 'dispatched', 'in_use'])
            ->when(! $isAdmin, fn ($q) => $q->where('client_id', $user->id))
            ->latest('requested_start_at')
            ->limit(6)
            ->get();

        $recentStatusLogs = ServiceStatusLog::query()
            ->with(['service:id,code,name,type,location', 'user:id,name,rank'])
            ->latest()
            ->limit(8)
            ->get();

        $upcomingSchedules = ServiceSchedule::query()
            ->with(['service:id,code,name,type,location', 'assignedUser:id,name,rank'])
            ->whereIn('status', ['scheduled', 'in_progress'])
            ->where('end_at', '>=', now())
            ->orderBy('start_at')
            ->limit(6)
            ->get();

        $recentRequests = ServiceRequest::query()
            ->with(['service:id,code,name,type,location', 'client:id,name,rank,unit'])
            ->when(! $isAdmin, fn ($q) => $q->where('client_id', $user->id))
            ->latest()
            ->limit(6)
            ->get();

        $operationalCount = ($statusCounts[ServiceStatus::Active->value] ?? 0)
            + ($statusCounts[ServiceStatus::InUse->value] ?? 0);
        $readinessRate = $totalServices > 0
            ? round(($operationalCount / $totalServices) * 100, 1)
            : 100.0;

        return Inertia::render('dashboard', [
            'isAdmin' => $isAdmin,
            'stats' => [
                'totalServices' => $totalServices,
                'myServices' => Service::query()->where('user_id', $user->id)->count(),
                'activeServices' => $statusCounts[ServiceStatus::Active->value] ?? 0,
                'inUseServices' => $statusCounts[ServiceStatus::InUse->value] ?? 0,
                'maintenanceServices' => $statusCounts[ServiceStatus::UnderMaintenance->value] ?? 0,
                'alertServices' => ($statusCounts[ServiceStatus::Damaged->value] ?? 0)
                    + ($statusCounts[ServiceStatus::Lost->value] ?? 0),
                'pendingRequests' => $pendingRequestsQuery->count(),
                'openIssues' => $openIssuesCount,
                'readinessRate' => $readinessRate,
            ],
            'statusDistribution' => $statusCounts,
            'typeDistribution' => $typeCounts,
            'activeBorrows' => $activeBorrows,
            'recentStatusLogs' => $recentStatusLogs,
            'upcomingSchedules' => $upcomingSchedules,
            'recentRequests' => $recentRequests,
            'lastRefreshedAt' => now()->toIso8601String(),
        ]);
    }
}
