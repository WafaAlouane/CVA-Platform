export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',
  PFN = 'PFN',
  PFS = 'PFS',
  ACTOR_A = 'ACTOR_A',
  ACTOR_B = 'ACTOR_B',
  ACTOR_C = 'ACTOR_C'
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  active: boolean;
  phone?: string;
  organizationId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface LoginResponse {
  token: string;
  type: string;
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  mustChangePassword: boolean;
}
