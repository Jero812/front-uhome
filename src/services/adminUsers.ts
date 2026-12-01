import { ApiError, apiRequest, getErrorMessage } from "./api";

export interface UserRole {
  id: number;
  name: string;
  description: string;
}

export interface RolePermission {
  id: number;
  name: string;
  description: string;
}

export interface RoleWithPermissions extends UserRole {
  permissions: RolePermission[];
}

export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  username: string;
  isActive: boolean;
  createdAt: string;
  roleId: number | null;
  role: UserRole | null;
}

export interface UserStatus {
  id: number;
  email: string;
  isActive: boolean;
}

async function requestJson<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await apiRequest(path, options);

  if (!response.ok) {
    throw new ApiError(await getErrorMessage(response), response.status);
  }

  return (await response.json()) as T;
}

export function getUsers(): Promise<AdminUser[]> {
  return requestJson<AdminUser[]>("/users");
}

export function getRoles(): Promise<RoleWithPermissions[]> {
  return requestJson<RoleWithPermissions[]>("/roles");
}

export function updateUserRole(
  userId: number,
  roleId: number,
): Promise<AdminUser> {
  return requestJson<AdminUser>(`/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ roleId }),
  });
}

export function activateUser(userId: number): Promise<UserStatus> {
  return requestJson<UserStatus>(`/users/${userId}/activate`, {
    method: "PATCH",
  });
}

export function deactivateUser(userId: number): Promise<UserStatus> {
  return requestJson<UserStatus>(`/users/${userId}/deactivate`, {
    method: "PATCH",
  });
}
