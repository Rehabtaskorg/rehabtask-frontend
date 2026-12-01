"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { visitsApi } from "@/services/visit.api";

export const visitQueryKeys = {
    booking: (bookingId) => ["booking-visits", bookingId],
    agency: (params) => ["agency-visits", params],
};

/**
 * Visit logs for one booking (therapist or agency view).
 * Polls every 30s while any visit is awaiting action so countdowns and
 * status changes made by the other party show up without a reload.
 */
export function useBookingVisits(bookingId) {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: visitQueryKeys.booking(bookingId),
        queryFn: async () => (await visitsApi.getBookingVisits(bookingId)).data.data ?? [],
        enabled: !!bookingId,
        staleTime: 15 * 1000,
        refetchInterval: (query) =>
            (query.state.data ?? []).some((v) => ["PENDING_AGENCY_VERIFICATION", "NEEDS_CORRECTION"].includes(v.verificationStatus))
                ? 30 * 1000
                : false,
    });
    return { visits: data ?? [], loading: isLoading, error: !!error, refetch };
}

/** Agency verification queue with per-status counts. */
export function useAgencyVisits({ status, page = 1, limit = 20 } = {}) {
    const params = { ...(status && { status }), page, limit };
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: visitQueryKeys.agency(params),
        queryFn: async () => (await visitsApi.getAgencyVisits(params)).data.data,
        staleTime: 15 * 1000,
        refetchInterval: 60 * 1000,
    });
    return {
        visits: data?.visits ?? [],
        total: data?.total ?? 0,
        counts: data?.counts ?? {},
        loading: isLoading,
        error: !!error,
        refetch,
    };
}

/** Invalidate every visit + booking query after a mutation. */
export function useInvalidateVisits() {
    const qc = useQueryClient();
    return useCallback(
        (bookingId) =>
            Promise.all([
                qc.invalidateQueries({ queryKey: ["agency-visits"] }),
                qc.invalidateQueries({ queryKey: ["booking-visits"] }),
                bookingId && qc.invalidateQueries({ queryKey: ["booking", bookingId] }),
            ]),
        [qc]
    );
}
