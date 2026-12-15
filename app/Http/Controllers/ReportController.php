<?php

namespace App\Http\Controllers;

use App\Enums\ServiceStatus;
use App\Enums\ServiceType;
use App\Models\Service;
use App\Models\ServiceFeedback;
use App\Models\ServiceRequest;
use App\Models\ServiceSchedule;
use App\Models\ServiceStatusLog;
use App\Services\PdfReportGenerator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(private readonly PdfReportGenerator $pdfGenerator) {}

    public function index(Request $request): Response
    {
        $filters = $this->extractFilters($request);

        $services = $this->filteredServicesQuery($filters)
            ->with(['owner:id,name,rank,unit'])
            ->withCount(['requests', 'schedules', 'feedbacks'])
            ->latest('updated_at')
            ->get();

        $serviceIds = $services->pluck('id');

        $maintenanceHistory = ServiceSchedule::query()
            ->with(['service:id,code,name,type,location', 'assignedUser:id,name,rank'])
            ->where('schedule_type', 'maintenance')
            ->whereIn('service_id', $serviceIds)
            ->when($filters['from'] !== '', fn ($q) => $q->where('start_at', '>=', $filters['from']))
            ->when($filters['to'] !== '', fn ($q) => $q->where('start_at', '<=', $filters['to'].' 23:59:59'))
            ->latest('start_at')
            ->limit(25)
            ->get();

        $usageHistory = ServiceRequest::query()
            ->with(['service:id,code,name,type,location', 'client:id,name,rank,unit'])
            ->whereIn('service_id', $serviceIds)
            ->when($filters['from'] !== '', fn ($q) => $q->where('requested_start_at', '>=', $filters['from']))
            ->when($filters['to'] !== '', fn ($q) => $q->where('requested_start_at', '<=', $filters['to'].' 23:59:59'))
            ->latest('requested_start_at')
            ->limit(25)
            ->get();

        $statusHistory = ServiceStatusLog::query()
            ->with(['service:id,code,name,type', 'user:id,name,rank'])
            ->whereIn('service_id', $serviceIds)
            ->latest()
            ->limit(25)
            ->get();

        $totalServices = $services->count();
        $activeOrInUse = $services->whereIn('status', [ServiceStatus::Active->value, ServiceStatus::InUse->value])->count();
        $availabilityRate = $totalServices > 0 ? round(($activeOrInUse / $totalServices) * 100, 1) : 100.0;

        $completedRequests = $usageHistory->whereIn('status', ['returned', 'completed'])->count();
        $totalRequests = $usageHistory->count();
        $returnComplianceRate = $totalRequests > 0 ? round(($completedRequests / $totalRequests) * 100, 1) : 100.0;

        $avgRating = ServiceFeedback::query()
            ->whereIn('service_id', $serviceIds)
            ->whereNotNull('rating')
            ->avg('rating');

        $locations = Service::query()->select('location')->distinct()->orderBy('location')->pluck('location')->values();

        return Inertia::render('reports/index', [
            'filters' => $filters,
            'options' => [
                'types' => ServiceType::values(),
                'statuses' => ServiceStatus::values(),
                'locations' => $locations,
            ],
            'metrics' => [
                'totalServices' => $totalServices,
                'availabilityRate' => $availabilityRate,
                'totalRequests' => $totalRequests,
                'returnComplianceRate' => $returnComplianceRate,
                'maintenanceCount' => $maintenanceHistory->count(),
                'averageRating' => $avgRating !== null ? round((float) $avgRating, 2) : null,
            ],
            'services' => $services,
            'usageHistory' => $usageHistory,
            'maintenanceHistory' => $maintenanceHistory,
            'statusHistory' => $statusHistory,
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $filters = $this->extractFilters($request);
        $services = $this->filteredServicesQuery($filters)
            ->with(['owner:id,name'])
            ->withCount(['requests', 'schedules'])
            ->orderBy('code')
            ->get();

        $filename = 'services-monitoring-report-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($services): void {
            $handle = fopen('php://output', 'wb');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'Code',
                'Name',
                'Type',
                'Status',
                'Location',
                'Serial Number',
                'Owner',
                'Requests Count',
                'Schedules Count',
                'Date Added',
                'Last Updated',
            ]);

            foreach ($services as $service) {
                fputcsv($handle, [
                    $service->code,
                    $service->name,
                    $service->type,
                    $service->status,
                    $service->location,
                    $service->serial_number ?? '',
                    $service->owner?->name ?? '',
                    (string) ($service->requests_count ?? 0),
                    (string) ($service->schedules_count ?? 0),
                    $service->created_at?->toDateTimeString() ?? '',
                    $service->updated_at?->toDateTimeString() ?? '',
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function exportPdf(Request $request): HttpResponse
    {
        $filters = $this->extractFilters($request);
        $services = $this->filteredServicesQuery($filters)
            ->withCount(['requests', 'schedules'])
            ->orderBy('code')
            ->get();

        $total = $services->count();
        $activeCount = $services->where('status', ServiceStatus::Active->value)->count();
        $inUseCount = $services->where('status', ServiceStatus::InUse->value)->count();
        $maintCount = $services->where('status', ServiceStatus::UnderMaintenance->value)->count();

        $rows = $services->map(fn (Service $service): array => [
            $service->code,
            $service->name,
            $service->type,
            $service->status,
            $service->location,
        ])->values()->all();

        $pdfBytes = $this->pdfGenerator->generate(
            title: 'SERVICES MONITORING - MILITARY SERVICES & EQUIPMENT REPORT',
            subtitle: 'Generated '.now()->format('Y-m-d H:i:s').' | System v'.config('app.version').' | Author: '.config('app.author'),
            summaryLines: [
                "Total Tracked Services: {$total} | Active: {$activeCount} | In Use: {$inUseCount} | Under Maintenance: {$maintCount}",
                'Filters: Type='.$filters['type'].' | Status='.$filters['status'].' | Location='.$filters['location'],
            ],
            headers: ['Code', 'Name', 'Type', 'Status', 'Location'],
            rows: $rows,
        );

        $filename = 'services-monitoring-report-'.now()->format('Ymd-His').'.pdf';

        return response($pdfBytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * @return array{type: string, status: string, location: string, from: string, to: string}
     */
    private function extractFilters(Request $request): array
    {
        $type = trim((string) $request->string('type', 'all'));
        $status = trim((string) $request->string('status', 'all'));
        $location = trim((string) $request->string('location', 'all'));
        $from = trim((string) $request->string('from', ''));
        $to = trim((string) $request->string('to', ''));

        return [
            'type' => $type !== '' ? $type : 'all',
            'status' => $status !== '' ? $status : 'all',
            'location' => $location !== '' ? $location : 'all',
            'from' => $from,
            'to' => $to,
        ];
    }

    /**
     * @param  array{type: string, status: string, location: string, from: string, to: string}  $filters
     * @return Builder<Service>
     */
    private function filteredServicesQuery(array $filters): Builder
    {
        return Service::query()
            ->when($filters['type'] !== 'all', fn (Builder $q) => $q->where('type', $filters['type']))
            ->when($filters['status'] !== 'all', fn (Builder $q) => $q->where('status', $filters['status']))
            ->when($filters['location'] !== 'all', fn (Builder $q) => $q->where('location', $filters['location']));
    }
}
