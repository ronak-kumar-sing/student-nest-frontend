import { generateIdempotencyKey } from "./idempotency";
import { createApiClient } from "./client";
import { env } from "@/lib/env";
import { getFirebaseAuth } from "@/lib/firebase";
import type { components } from "./schema";

export type RoomCard = components["schemas"]["RoomCardDto"];
export type PropertyPublic = components["schemas"]["PropertyPublicDto"];
export type PropertyOwner = components["schemas"]["PropertyOwnerDto"];
export type CreatePropertyInput = components["schemas"]["CreatePropertyDto"];
export type UpdatePropertyInput = components["schemas"]["UpdatePropertyDto"];
export type ImageUploadsRequest = components["schemas"]["ImageUploadsRequestDto"];
export type ImageUploadsResponse = components["schemas"]["ImageUploadsResponseDto"];
export type ImageUploadSlot = components["schemas"]["ImageUploadSlotDto"];
export type ImageRef = components["schemas"]["ImageRefDto"];
export type PropertyActionInput = components["schemas"]["PropertyActionDto"];
export type FavoriteCard = components["schemas"]["FavoriteCardDto"];
export type Booking = components["schemas"]["BookingDto"];
export type OwnerBooking = components["schemas"]["OwnerBookingDto"];
export type BookingActionInput = components["schemas"]["BookingActionDto"];
export type Tour = components["schemas"]["TourDto"];
export type TourStatus = components["schemas"]["TourDto"]["status"];
export type TourMode = components["schemas"]["TourDto"]["mode"];
export type CreateTourInput = components["schemas"]["CreateTourDto"];
export type TourActionInput = components["schemas"]["TourActionDto"];
export type OwnerAnalyticsSummary = components["schemas"]["OwnerSummaryDto"];
export type PropertyAnalytics = components["schemas"]["PropertyAnalyticsDto"];
export type Review = components["schemas"]["ReviewDto"];
export type ReviewList = components["schemas"]["ReviewListDto"];
export type ReviewSummary = components["schemas"]["ReviewSummaryDto"];
export type VerificationRequest = components["schemas"]["VerificationDto"];
export type CreateVerificationInput = components["schemas"]["CreateVerificationDto"];
export type CreateVerificationResponse = components["schemas"]["CreateVerificationResponseDto"];
export type UploadFileRequest = components["schemas"]["UploadFileRequestDto"];
export type UploadUrlsRequest = components["schemas"]["UploadUrlsRequestDto"];
export type UploadUrlsResponse = components["schemas"]["UploadUrlsResponseDto"];
export type VerificationActionInput = components["schemas"]["VerificationActionDto"];
export type VerificationActionResponse = components["schemas"]["VerificationActionResponseDto"];
export type CityDto = components["schemas"]["CityDto"];
export type SearchSuggestion = components["schemas"]["SuggestionDto"];
export type SearchFacets = components["schemas"]["SearchFacetsDto"];
export type UserMe = components["schemas"]["UserMeDto"];
export type SearchRoomsResponse = components["schemas"]["SearchRoomsResponseDto"];
export type RoomType = components["schemas"]["RoomCardDto"]["roomType"];
export type GenderPolicy = components["schemas"]["RoomCardDto"]["genderPolicy"];
export type Amenity = NonNullable<components["schemas"]["PropertyPublicDto"]["amenities"]>[number];
export type BookingStatus = components["schemas"]["BookingDto"]["status"];
export type PropertyStatus = components["schemas"]["PropertyPublicDto"]["status"];
export type UpdateProfile = components["schemas"]["UpdateProfileDto"];
export type Gender = NonNullable<components["schemas"]["UserMeDto"]["gender"]>;

export const api = createApiClient({
  baseUrl: env.apiUrl,
  getToken: async () => {
    if (typeof window === "undefined") return null;
    try {
      const auth = getFirebaseAuth();
      return (await auth.currentUser?.getIdToken()) || null;
    } catch {
      return null;
    }
  },
});

export const sendEmailOtp = (email: string) =>
  api.request<{ expiresInSec: number; resendAfterSec: number }>(
    "POST",
    "/auth/otp/email/send",
    { body: { email }, auth: "none" }
  );

export const verifyEmailOtp = (email: string, code: string) =>
  api.request<{ customToken: string; isNewUser: boolean }>(
    "POST",
    "/auth/otp/email/verify",
    { body: { email, code }, auth: "none" }
  );

export const signup = (body: {
  role: "student" | "owner";
  displayName: string;
  acceptedTermsVersion: string;
  marketingOptIn?: boolean;
}) =>
  api.request<{ user: UserMe; refreshToken: boolean }>(
    "POST",
    "/auth/signup",
    { body, auth: "required" }
  );

export const getMe = () =>
  api.request<UserMe>("GET", "/users/me", { auth: "required" });

export const updateMe = (body: UpdateProfile) =>
  api.request<UserMe>("PATCH", "/users/me", { body, auth: "required" });

export const becomeOwner = (body: components["schemas"]["BecomeOwnerDto"] = {}) =>
  api.request<components["schemas"]["BecomeOwnerResponseDto"]>("POST", "/users/me/become-owner", {
    body,
    auth: "required",
  });

export const searchRooms = (
  params: Record<string, string | number | boolean | string[] | undefined | null>
) =>
  api.request<SearchRoomsResponse>("GET", "/search/rooms", {
    query: params,
    auth: "optional",
  });

export const searchCities = (
  params?: string | { q?: string; limit?: number }
) => {
  const query =
    typeof params === "string"
      ? { q: params }
      : params
        ? { q: params.q, limit: params.limit }
        : undefined;
  return api.request<CityDto[]>("GET", "/search/cities", {
    query,
    auth: "none",
  });
};

export const searchSuggest = (q: string, city?: string) =>
  api.request<SearchSuggestion[]>("GET", "/search/suggest", {
    query: { q, city },
    auth: "none",
  });

export const getProperty = (id: string) =>
  api.request<PropertyPublic>("GET", `/properties/${id}`, {
    auth: "optional",
  });

export const getMyProperties = (params?: {
  status?: string;
  cursor?: string;
  limit?: number;
}) =>
  api.request<components["schemas"]["PageMetaDto"] & { items: PropertyOwner[] }>(
    "GET",
    "/properties/mine",
    { query: params, auth: "required" }
  );

export const createProperty = (
  body: CreatePropertyInput,
  idempotencyKey?: string
) => {
  const headers: Record<string, string> = {};
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  return api.request<PropertyOwner>("POST", "/properties", {
    body,
    headers,
    auth: "required",
  });
};

export const updateProperty = (id: string, body: UpdatePropertyInput) =>
  api.request<PropertyOwner>("PATCH", `/properties/${id}`, {
    body,
    auth: "required",
  });

export const requestPropertyImageUploads = (
  id: string,
  body: ImageUploadsRequest
) =>
  api.request<ImageUploadsResponse>("POST", `/properties/${id}/image-uploads`, {
    body,
    auth: "required",
  });

export const setPropertyImages = (id: string, images: ImageRef[]) =>
  api.request<PropertyOwner>("PUT", `/properties/${id}/images`, {
    body: { images } satisfies components["schemas"]["SetImagesDto"],
    auth: "required",
  });

export const propertyAction = (
  id: string,
  action: PropertyActionInput["action"]
) =>
  api.request<PropertyOwner>("POST", `/properties/${id}/actions`, {
    body: { action },
    auth: "required",
  });

export const deleteProperty = (id: string) =>
  api.request<components["schemas"]["DeletePropertyResponseDto"]>(
    "DELETE",
    `/properties/${id}`,
    { auth: "required" }
  );

export const getFavorites = (params?: { cursor?: string; limit?: number }) =>
  api.request<components["schemas"]["PageMetaDto"] & { items: FavoriteCard[] }>(
    "GET",
    "/favorites",
    { query: params, auth: "required" }
  );

export const addFavorite = (id: string) =>
  api.request<components["schemas"]["FavoriteAddedDto"]>(
    "PUT",
    `/favorites/${id}`,
    { auth: "required" }
  );

export const removeFavorite = (id: string) =>
  api.request<components["schemas"]["FavoriteDeletedDto"]>(
    "DELETE",
    `/favorites/${id}`,
    { auth: "required" }
  );

export const getMyBookings = (params?: { status?: string; cursor?: string }) =>
  api.request<components["schemas"]["PageMetaDto"] & { items: Booking[] }>(
    "GET",
    "/bookings",
    { query: params, auth: "required" }
  );

export const getBooking = (id: string) =>
  api.request<Booking>("GET", `/bookings/${id}`, { auth: "required" });

export const bookingAction = (id: string, body: BookingActionInput) =>
  api.request<Booking>("POST", `/bookings/${id}/actions`, {
    body,
    auth: "required",
  });

export const getOwnerBookings = (params?: {
  status?: string;
  propertyId?: string;
  cursor?: string;
  limit?: number;
}) =>
  api.request<components["schemas"]["PageMetaDto"] & { items: OwnerBooking[] }>(
    "GET",
    "/owners/bookings",
    { query: params, auth: "required" }
  );

export const createBooking = (
  body: {
    propertyId: string;
    moveInDate: string;
    durationMonths: number;
    occupants?: number;
    message?: string;
  },
  idempotencyKey?: string
) => {
  const headers: Record<string, string> = {};
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  const payload: components["schemas"]["CreateBookingDto"] = {
    ...body,
    occupants: body.occupants ?? 1,
  };
  return api.request<Booking>("POST", "/bookings", {
    body: payload,
    headers,
    auth: "required",
  });
};

export const getTours = (params?: {
  role?: "student" | "owner";
  status?: string;
  cursor?: string;
  limit?: number;
}) =>
  api.request<components["schemas"]["PageMetaDto"] & { items: Tour[] }>(
    "GET",
    "/tours",
    { query: params, auth: "required" }
  );

export const getTour = (id: string) =>
  api.request<Tour>("GET", `/tours/${id}`, { auth: "required" });

export const createTour = (body: CreateTourInput, idempotencyKey?: string) => {
  const headers: Record<string, string> = {};
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  return api.request<Tour>("POST", "/tours", {
    body,
    headers,
    auth: "required",
  });
};

export const tourAction = (id: string, body: TourActionInput) =>
  api.request<Tour>("POST", `/tours/${id}/actions`, {
    body,
    auth: "required",
  });

export const getOwnerAnalyticsSummary = (params?: {
  from?: string;
  to?: string;
}) =>
  api.request<OwnerAnalyticsSummary>("GET", "/owners/analytics/summary", {
    query: params,
    auth: "required",
  });

export const getPropertyAnalytics = (
  propertyId: string,
  params?: { from?: string; to?: string; granularity?: "day" | "week" }
) =>
  api.request<PropertyAnalytics>(
    "GET",
    `/owners/analytics/properties/${propertyId}`,
    { query: params, auth: "required" }
  );

export const getPropertyReviews = (
  propertyId: string,
  params?: { sort?: "recent" | "helpful"; cursor?: string; limit?: number }
) =>
  api.request<ReviewList>("GET", `/properties/${propertyId}/reviews`, {
    query: params,
    auth: "optional",
  });

export const markReviewHelpful = (id: string) =>
  api.request<components["schemas"]["HelpfulCountDto"]>(
    "PUT",
    `/reviews/${id}/helpful`,
    { auth: "required" }
  );

export const unmarkReviewHelpful = (id: string) =>
  api.request<components["schemas"]["HelpfulCountDto"]>(
    "DELETE",
    `/reviews/${id}/helpful`,
    { auth: "required" }
  );

export const getMyVerification = () =>
  api.request<VerificationRequest>("GET", "/verification/requests/me", {
    auth: "required",
  });

export const createVerification = (body: CreateVerificationInput) =>
  api.request<CreateVerificationResponse>("POST", "/verification/requests", {
    body,
    auth: "required",
  });

export const requestVerificationUploadUrls = (
  id: string,
  body: UploadUrlsRequest
) =>
  api.request<UploadUrlsResponse>(
    "POST",
    `/verification/requests/${id}/upload-urls`,
    { body, auth: "required" }
  );

export const verificationAction = (
  id: string,
  action: VerificationActionInput["action"]
) =>
  api.request<VerificationActionResponse>(
    "POST",
    `/verification/requests/${id}/actions`,
    { body: { action }, auth: "required" }
  );

export type Thread = components["schemas"]["ThreadDto"];
export type Message = components["schemas"]["MessageDto"];
type InboxPage<T> = { items: T[]; nextCursor?: string | null; hasMore: boolean };

export const listThreads = (cursor?: string) =>
  api.request<InboxPage<Thread>>("GET", "/inquiries", { auth: "required", query: { cursor } });

export const listMessages = (id: string, cursor?: string) =>
  api.request<InboxPage<Message>>("GET", `/inquiries/${encodeURIComponent(id)}/messages`, {
    auth: "required",
    query: { cursor },
  });

export const openConversation = (propertyId: string, text: string) =>
  api.request<Thread>("POST", "/inquiries", {
    auth: "required",
    body: { propertyId, text },
    headers: { "Idempotency-Key": generateIdempotencyKey() },
  });

export const sendMessage = (id: string, text: string) =>
  api.request<Message>("POST", `/inquiries/${encodeURIComponent(id)}/messages`, {
    auth: "required",
    body: { text },
    headers: { "Idempotency-Key": generateIdempotencyKey() },
  });

export const readThread = (id: string) =>
  api.request<Thread>("POST", `/inquiries/${encodeURIComponent(id)}/read`, { auth: "required" });
