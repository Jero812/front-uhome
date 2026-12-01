import type { APIRequestContext } from "@playwright/test";

import { getApiUrl, getRoleCredentials, type RoleCredentials } from "./env";

interface LoginApiResult {
  token: string;
  userId: number;
}

async function loginApi(
  request: APIRequestContext,
  credentials: RoleCredentials,
): Promise<LoginApiResult | null> {
  const apiUrl = getApiUrl();
  if (!apiUrl) return null;

  const response = await request.post(`${apiUrl}/auth/login`, {
    data: {
      email: credentials.email,
      password: credentials.password,
    },
  });

  if (!response.ok()) {
    return null;
  }

  const payload = (await response.json()) as {
    access_token?: string;
    user?: { id?: number | string };
  };

  if (!payload.access_token || payload.user?.id === undefined) {
    return null;
  }

  return {
    token: payload.access_token,
    userId: Number(payload.user.id),
  };
}

/**
 * Elimina únicamente un usuario temporal recién creado por auth.spec.ts.
 * Exige prefijo "e2e." en el correo y credenciales de admin para usar
 * DELETE /users/:id sin afectar cuentas reales.
 */
export async function cleanupTemporaryUser(
  request: APIRequestContext,
  userId: number,
  email: string,
): Promise<void> {
  if (!Number.isInteger(userId) || userId <= 0) return;
  if (!email.toLowerCase().startsWith("e2e.")) return;

  const apiUrl = getApiUrl();
  const adminCredentials = getRoleCredentials("admin");
  if (!apiUrl || !adminCredentials) return;

  const session = await loginApi(request, adminCredentials);
  if (!session) return;

  await request.delete(`${apiUrl}/users/${userId}`, {
    headers: {
      Authorization: `Bearer ${session.token}`,
    },
  });
}

/**
 * Asegura que una propiedad concreta no quede marcada como favorita para la
 * cuenta de estudiante de pruebas si el test falló antes de quitarla por UI.
 */
export async function cleanupFavorite(
  request: APIRequestContext,
  studentCredentials: RoleCredentials,
  propertyId: number,
): Promise<void> {
  if (!Number.isInteger(propertyId) || propertyId <= 0) return;

  const apiUrl = getApiUrl();
  if (!apiUrl) return;

  const session = await loginApi(request, studentCredentials);
  if (!session) return;

  await request.delete(
    `${apiUrl}/favorites/user/${session.userId}/property/${propertyId}`,
    {
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    },
  );
}

/**
 * Respaldo de limpieza: elimina únicamente la amenidad creada por la prueba si
 * el flujo UI falló antes de borrarla.
 */
export async function cleanupTemporaryAmenity(
  request: APIRequestContext,
  amenityId: number,
): Promise<void> {
  if (!Number.isInteger(amenityId) || amenityId <= 0) return;

  const apiUrl = getApiUrl();
  const adminCredentials = getRoleCredentials("admin");
  if (!apiUrl || !adminCredentials) return;

  const session = await loginApi(request, adminCredentials);
  if (!session) return;

  await request.delete(`${apiUrl}/amenities/${amenityId}`, {
    headers: {
      Authorization: `Bearer ${session.token}`,
    },
  });
}

/**
 * Respaldo de limpieza: elimina únicamente la propiedad creada por la prueba
 * si el flujo UI falló antes de borrarla.
 */
export async function cleanupTemporaryProperty(
  request: APIRequestContext,
  landlordCredentials: RoleCredentials,
  propertyId: number,
): Promise<void> {
  if (!Number.isInteger(propertyId) || propertyId <= 0) return;

  const apiUrl = getApiUrl();
  if (!apiUrl) return;

  const session = await loginApi(request, landlordCredentials);
  if (!session) return;

  await request.delete(`${apiUrl}/properties/${propertyId}`, {
    headers: {
      Authorization: `Bearer ${session.token}`,
    },
  });
}
