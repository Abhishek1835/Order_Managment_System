export type UserRole = 'REQUESTER' | 'EXECUTIVE' | 'MANAGER' | 'DATA_ADMIN' | 'ADMIN';

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
  failedAttempts: number;
  lockedUntil?: string | null;
  lastLogin?: string | null;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: AuthUser;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
  active: boolean;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
}
