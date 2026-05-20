import type { ApiBadge, ApiBadgeReservation, ApiError } from "@galadrim-tools/shared";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { APPLICATION_JSON_HEADERS, fetchBackendJson, getErrorMessage } from "./client";
import { queryKeys } from "./query-keys";

export type ApiReservationUser = {
    id: number;
    username: string;
    imageUrl?: string;
};

export type ApiBadgeWithOffice = ApiBadge & {
    office?: { id: number; name: string };
};

export type ApiBadgeReservationWithRelations = ApiBadgeReservation & {
    badge?: ApiBadge;
    user?: ApiReservationUser;
};

type BadgeReservationMutationResponse = {
    message: string;
    reservation: ApiBadgeReservationWithRelations;
};

// --- queries ---

async function fetchBadges() {
    const res = await fetchBackendJson<ApiBadgeWithOffice[], ApiError>("/badges", "GET");

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible de récupérer les badges"));
    }

    return res.json;
}

export function badgesQueryOptions() {
    return queryOptions({
        queryKey: queryKeys.badges(),
        queryFn: fetchBadges,
        retry: false,
    });
}

async function fetchBadgeReservations(opts: { badgeId?: number; mine?: boolean }) {
    const params = new URLSearchParams();
    if (opts.badgeId !== undefined) params.set("badgeId", String(opts.badgeId));
    if (opts.mine) params.set("mine", "true");

    const query = params.toString();
    const res = await fetchBackendJson<ApiBadgeReservationWithRelations[], ApiError>(
        query ? `/badgeReservations?${query}` : "/badgeReservations",
        "GET",
    );

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible de récupérer les réservations"));
    }

    return res.json;
}

export function badgeReservationsQueryOptions(opts: { badgeId?: number; mine?: boolean } = {}) {
    return queryOptions({
        queryKey: queryKeys.badgeReservations(opts),
        queryFn: () => fetchBadgeReservations(opts),
        retry: false,
    });
}

// --- mutations ---

export type CreateBadgeReservationInput = {
    badgeId: number;
    /** yyyy-MM-dd */
    startDate: string;
    /** yyyy-MM-dd */
    endDate: string;
    responsibilityAccepted: boolean;
};

async function createBadgeReservation(input: CreateBadgeReservationInput) {
    const res = await fetchBackendJson<BadgeReservationMutationResponse, ApiError>(
        "/badgeReservations",
        "POST",
        {
            body: JSON.stringify(input),
            headers: APPLICATION_JSON_HEADERS,
        },
    );

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible de réserver le badge"));
    }

    return res.json;
}

async function markBadgePickedUp(reservationId: number) {
    const res = await fetchBackendJson<BadgeReservationMutationResponse, ApiError>(
        `/badgeReservations/${reservationId}/pickup`,
        "POST",
    );

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible de marquer le badge comme récupéré"));
    }

    return res.json;
}

async function markBadgeReturned(reservationId: number) {
    const res = await fetchBackendJson<BadgeReservationMutationResponse, ApiError>(
        `/badgeReservations/${reservationId}/return`,
        "POST",
    );

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible de marquer le badge comme rendu"));
    }

    return res.json;
}

async function cancelBadgeReservation(reservationId: number) {
    const res = await fetchBackendJson<BadgeReservationMutationResponse, ApiError>(
        `/badgeReservations/${reservationId}/cancel`,
        "POST",
    );

    if (!res.ok) {
        throw new Error(getErrorMessage(res.json, "Impossible d'annuler la réservation"));
    }

    return res.json;
}

// Broad prefix invalidation: refreshes every badgeReservations query
// regardless of its { badgeId, mine } filter.
function useBadgeReservationsInvalidation() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: ["badgeReservations"] });
}

export function useCreateBadgeReservationMutation() {
    const invalidate = useBadgeReservationsInvalidation();

    return useMutation({
        mutationFn: (input: CreateBadgeReservationInput) => createBadgeReservation(input),
        onSuccess: () => invalidate(),
    });
}

export function useMarkBadgePickedUpMutation() {
    const invalidate = useBadgeReservationsInvalidation();

    return useMutation({
        mutationFn: (reservationId: number) => markBadgePickedUp(reservationId),
        onSuccess: () => invalidate(),
    });
}

export function useMarkBadgeReturnedMutation() {
    const invalidate = useBadgeReservationsInvalidation();

    return useMutation({
        mutationFn: (reservationId: number) => markBadgeReturned(reservationId),
        onSuccess: () => invalidate(),
    });
}

export function useCancelBadgeReservationMutation() {
    const invalidate = useBadgeReservationsInvalidation();

    return useMutation({
        mutationFn: (reservationId: number) => cancelBadgeReservation(reservationId),
        onSuccess: () => invalidate(),
    });
}
