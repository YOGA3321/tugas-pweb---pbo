export type ThemeMode = 'light' | 'dark';
export type AccentName = 'blue' | 'zinc' | 'violet' | 'rose' | 'amber' | 'emerald' | 'teal';

export interface ThemePreference {
    mode: ThemeMode;
    accent: AccentName;
    locale: 'id' | 'en';
}

export interface Role {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    permissions: string[];
    is_system?: boolean;
    users_count?: number;
}

export interface Department {
    id: number;
    name: string;
    code: string;
    description?: string | null;
}

export interface OfficeLocation {
    id: number;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    radius_meters: number;
    allowed_ip_prefix?: string | null;
    is_active: boolean;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    employee_code?: string | null;
    phone?: string | null;
    position?: string | null;
    timezone: string;
    role: Role | null;
    department: Department | null;
    has_face_data: boolean;
    face_driver_mismatch?: boolean;
    theme_preference: ThemePreference;
}

export interface WorkSchedule {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    work_days: number[];
    late_tolerance_minutes: number;
    early_access_minutes: number;
    is_active: boolean;
}

export interface WorkActivity {
    id: number;
    plan_description: string;
    realisasi_description?: string | null;
}

export interface WorkAttendance {
    id: number;
    user_id: number;
    date: string;
    clock_in_at: string | null;
    clock_out_at: string | null;
    work_type: string;
    latitude: number | null;
    longitude: number | null;
    accuracy_meters: number | null;
    distance_meters: number | null;
    location_address: string | null;
    checkout_latitude?: number | null;
    checkout_longitude?: number | null;
    checkout_address?: string | null;
    ip_address: string | null;
    user_agent: string | null;
    location_label: string | null;
    is_location_suspicious: boolean;
    suspicion_reason?: string | null;
    status: string;
    face_confidence: number | null;
    work_duration_minutes: number;
    work_duration_label: string;
    missed_clock_out?: boolean;
    activity?: WorkActivity | null;
    user?: {
        id: number;
        name: string;
        email: string;
        employee_code?: string | null;
        role?: Role | null;
        department?: Department | null;
    };
}

export interface GpsSample {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
}

export interface OvertimeRequest {
    id: number;
    user_id: number;
    overtime_date: string;
    planned_start_time: string;
    planned_end_time: string;
    max_duration_minutes: number;
    reason: string;
    source: 'employee' | 'hrd_assigned';
    status: 'pending' | 'approved' | 'rejected' | 'completed' | 'missed_checkout';
    review_note?: string | null;
    clock_in_at?: string | null;
    clock_out_at?: string | null;
    distance_meters?: number | null;
    checkout_distance_meters?: number | null;
    face_confidence?: number | null;
    realisasi_description?: string | null;
    overtime_minutes: number;
    duration_minutes: number;
    duration_label: string;
    missed_clock_out?: boolean;
    reviewer?: { id: number; name: string } | null;
    office_location?: { id: number; name: string } | null;
    user?: {
        id: number;
        name: string;
        email: string;
        employee_code?: string | null;
        role?: { id: number; name: string } | null;
        department?: { id: number; name: string } | null;
    };
}

export interface SharedPageProps {
    appName: string;
    faceDriver: 'browser' | 'azure';
    auth: {
        user: AuthUser | null;
    };
    availablePermissions: Record<string, string>;
    flash: {
        id?: string | null;
        success?: string | null;
        error?: string | null;
    };
    errors: Record<string, string>;
    [key: string]: unknown;
}
