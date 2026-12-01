import { ApiError, apiRequest, getErrorMessage } from "./api";
import type { PropertyAmenity, PropertyType } from "./properties";

export interface CatalogItem {
  id: number;
  name: string;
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

async function requestDelete(path: string): Promise<void> {
  const response = await apiRequest(path, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new ApiError(await getErrorMessage(response), response.status);
  }
}

export function getAmenities(): Promise<PropertyAmenity[]> {
  return requestJson<PropertyAmenity[]>("/amenities");
}

export function createAmenity(name: string): Promise<PropertyAmenity> {
  return requestJson<PropertyAmenity>("/amenities", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
}

export function updateAmenity(
  id: number,
  name: string,
): Promise<PropertyAmenity> {
  return requestJson<PropertyAmenity>(`/amenities/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
}

export function deleteAmenity(id: number): Promise<void> {
  return requestDelete(`/amenities/${id}`);
}

export function getPropertyTypes(): Promise<PropertyType[]> {
  return requestJson<PropertyType[]>("/property-types");
}

export function createPropertyType(name: string): Promise<PropertyType> {
  return requestJson<PropertyType>("/property-types", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
}

export function updatePropertyType(
  id: number,
  name: string,
): Promise<PropertyType> {
  return requestJson<PropertyType>(`/property-types/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
}

export function deletePropertyType(id: number): Promise<void> {
  return requestDelete(`/property-types/${id}`);
}
