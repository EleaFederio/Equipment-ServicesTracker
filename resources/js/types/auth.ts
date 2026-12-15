export type User = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'client';
    is_active: boolean;
    unit?: string | null;
    rank?: string | null;
    phone?: string | null;
    avatar?: string | null;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
