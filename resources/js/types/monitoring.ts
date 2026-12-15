import type { User } from './auth';

export type ServiceType =
    | 'Vehicle'
    | 'Equipment'
    | 'Facility'
    | 'Personnel'
    | 'Weapon';

export type ServiceStatus =
    | 'Active'
    | 'Under Maintenance'
    | 'Inactive'
    | 'In Use'
    | 'Decommissioned'
    | 'Lost'
    | 'Damaged';

export type ServiceStatusLog = {
    id: number;
    service_id: number;
    changed_by: number | null;
    previous_status: string | null;
    new_status: string;
    notes: string | null;
    created_at: string;
    user?: Pick<User, 'id' | 'name' | 'rank'> | null;
    service?: Pick<Service, 'id' | 'code' | 'name' | 'type' | 'location'> | null;
};

export type ServiceSchedule = {
    id: number;
    service_id: number;
    user_id: number;
    assigned_to_user_id: number | null;
    assigned_to_name: string | null;
    schedule_type: 'dispatch' | 'maintenance';
    title: string;
    status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
    start_at: string;
    end_at: string;
    returned_at: string | null;
    notes: string | null;
    can_manage?: boolean;
    service?: Pick<
        Service,
        'id' | 'code' | 'name' | 'type' | 'status' | 'location'
    > | null;
    assigned_user?: Pick<User, 'id' | 'name' | 'rank' | 'unit'> | null;
    creator?: Pick<User, 'id' | 'name' | 'rank'> | null;
};

export type ServiceRequestItem = {
    id: number;
    request_number: string;
    service_id: number;
    client_id: number;
    approved_by: number | null;
    purpose: string;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    status:
        | 'pending'
        | 'approved'
        | 'dispatched'
        | 'in_use'
        | 'returned'
        | 'completed'
        | 'rejected'
        | 'cancelled';
    requested_start_at: string;
    requested_end_at: string;
    dispatched_at: string | null;
    returned_at: string | null;
    return_condition: string | null;
    documentation_notes: string | null;
    attachment_path: string | null;
    attachment_url: string | null;
    admin_notes: string | null;
    created_at: string;
    updated_at: string;
    feedbacks_count?: number;
    can_process?: boolean;
    can_cancel?: boolean;
    service?: Pick<
        Service,
        'id' | 'code' | 'name' | 'type' | 'status' | 'location' | 'picture_url'
    > | null;
    client?: Pick<User, 'id' | 'name' | 'email' | 'rank' | 'unit' | 'phone'> | null;
    approver?: Pick<User, 'id' | 'name' | 'rank'> | null;
};

export type ServiceFeedbackItem = {
    id: number;
    service_id: number;
    service_request_id: number | null;
    user_id: number;
    kind: 'feedback' | 'issue';
    severity: 'low' | 'medium' | 'high' | 'critical';
    rating: number | null;
    subject: string;
    message: string;
    status: 'open' | 'in_review' | 'resolved';
    resolution_notes: string | null;
    resolved_by: number | null;
    resolved_at: string | null;
    created_at: string;
    can_resolve?: boolean;
    service?: Pick<
        Service,
        'id' | 'code' | 'name' | 'type' | 'status' | 'location'
    > | null;
    service_request?: Pick<ServiceRequestItem, 'id' | 'request_number'> | null;
    user?: Pick<User, 'id' | 'name' | 'rank' | 'unit'> | null;
    resolver?: Pick<User, 'id' | 'name' | 'rank'> | null;
};

export type Service = {
    id: number;
    user_id: number;
    code: string;
    name: string;
    type: ServiceType;
    status: ServiceStatus;
    location: string;
    serial_number: string | null;
    description: string | null;
    picture_path: string | null;
    picture_url: string | null;
    created_at: string;
    updated_at: string;
    can_manage?: boolean;
    requests_count?: number;
    schedules_count?: number;
    feedbacks_count?: number;
    owner?: Pick<User, 'id' | 'name' | 'email' | 'rank' | 'unit'> | null;
    status_logs?: ServiceStatusLog[];
    schedules?: ServiceSchedule[];
    requests?: ServiceRequestItem[];
    feedbacks?: ServiceFeedbackItem[];
};

export type NotificationItem = {
    id: string;
    title: string;
    message: string;
    category: string;
    severity: 'info' | 'warning' | 'critical' | 'success';
    action_url: string | null;
    read_at: string | null;
    created_at_human: string;
};

export type SharedNotifications = {
    unreadCount: number;
    items: NotificationItem[];
};

export type MilitaryIntegration = {
    id: number;
    name: string;
    system_code: string;
    protocol: 'REST_JSON' | 'WEBHOOK' | 'CSV_BATCH';
    endpoint_url: string | null;
    api_key_preview: string | null;
    is_enabled: boolean;
    last_synced_at: string | null;
    last_sync_status: string | null;
    last_sync_message: string | null;
    created_at: string;
    creator?: Pick<User, 'id' | 'name'> | null;
};
