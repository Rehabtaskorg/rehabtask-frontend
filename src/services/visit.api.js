import { api } from "@/lib/api";

/** EMR visit verification endpoints. All return the raw axios promise. */
export const visitsApi = {
    // Therapist
    submitVisit: (bookingId, payload) => api.post(`/bookings/${bookingId}/visits`, payload),
    resubmitVisit: (visitLogId, payload) => api.put(`/visits/${visitLogId}`, payload),
    respondToExtension: (visitLogId, response) => api.post(`/visits/${visitLogId}/respond-extension`, { response }),

    // Both parties
    getBookingVisits: (bookingId) => api.get(`/bookings/${bookingId}/visits`),
    getVisit: (visitLogId) => api.get(`/visits/${visitLogId}`),

    // Agency
    getAgencyVisits: (params) => api.get("/agencies/visits", { params }),
    approveVisit: (visitLogId) => api.post(`/visits/${visitLogId}/verify`, { action: "APPROVE" }),
    requestCorrection: (visitLogId, reason, notes) =>
        api.post(`/visits/${visitLogId}/verify`, { action: "REQUEST_CORRECTION", reason, notes }),
    requestExtension: (visitLogId, reason) => api.post(`/visits/${visitLogId}/request-extension`, { reason }),
    exportReconciliation: (params) =>
        api.get("/agencies/reconciliation/export", { params, responseType: "blob" }),
};
