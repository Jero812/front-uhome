import { ApiError, apiRequest, getErrorMessage } from "./api";
import type {
  Property,
  PropertyAmenity,
  PropertyReview,
  VibeAnalysis,
} from "./properties";

export interface CreatePropertyBody {
  name: string;
  description: string;
  address: string;
  price: number;
  propertyTypeId: number;
  distanceToCampus: number;
  available?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  characteristics?: string[] | null;
  contractConditions?: string | null;
}

export type UpdatePropertyBody = Partial<CreatePropertyBody>;

export interface VibeScores {
  studentDensity: number;
  nightlife: number;
  studySpots: number;
  quietness: number;
  essentialSpots: number;
}

export interface CreateVibeBody extends VibeScores {
  propertyId: number;
}

export type UpdateVibeBody = Partial<VibeScores>;

export interface MessageResponse {
  message: string;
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

export function getMyProperties(): Promise<Property[]> {
  return requestJson<Property[]>("/properties/mine");
}

export function createProperty(body: CreatePropertyBody): Promise<Property> {
  return requestJson<Property>("/properties", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export function updateProperty(
  id: number,
  body: UpdatePropertyBody,
): Promise<Property> {
  return requestJson<Property>(`/properties/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export function deleteProperty(id: number): Promise<MessageResponse> {
  return requestJson<MessageResponse>(`/properties/${id}`, {
    method: "DELETE",
  });
}

export function setPropertyAmenities(
  propertyId: number,
  amenityIds: number[],
): Promise<PropertyAmenity[]> {
  return requestJson<PropertyAmenity[]>(`/properties/${propertyId}/amenities`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amenityIds }),
  });
}

export function getAmenities(): Promise<PropertyAmenity[]> {
  return requestJson<PropertyAmenity[]>("/amenities");
}

export function getAllReviews(): Promise<PropertyReview[]> {
  return requestJson<PropertyReview[]>("/reviews");
}

export function createVibeAnalysis(
  body: CreateVibeBody,
): Promise<VibeAnalysis> {
  return requestJson<VibeAnalysis>("/vibe-analysis", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export function updateVibeAnalysis(
  id: number,
  body: UpdateVibeBody,
): Promise<VibeAnalysis> {
  return requestJson<VibeAnalysis>(`/vibe-analysis/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
