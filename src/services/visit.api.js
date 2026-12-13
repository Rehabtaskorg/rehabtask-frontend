import { api } from "@/lib/api";

/** EMR visit verification endpoints. All return the raw axios promise. */
export const visitsApi = {
    // Therapist
    uploadVisitDocument: (bookingId, file) => {
        const formData = new FormData();
        formData.append("file", file);
        return api.post(`/bookings/${bookingId}/visit-documents`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },
    submitVisit: (bookingId, payload) => api.post(`/bookings/${bookingId}/visits`, payload),
    resubmitVisit: (visitLogId, payload) => api.put(`/visits/${visitLogId}`, payload),
    respondToExtension: (visitLogId, response) => api.post(`/visits/${visitLogId}/respond-extension`, { response }),

    // Both parties
    getBookingVisits: (bookingId) => api.get(`/bookings/${bookingId}/visits`),
    getVisit: (visitLogId) => api.get(`/visits/${visitLogId}`),
    getVisitDocument: (visitLogId) => api.get(`/visits/${visitLogId}/document`),
    getVisitSupportingDocument: (visitLogId) => api.get(`/visits/${visitLogId}/supporting-document`),

    // Agency
    getAgencyVisits: (params) => api.get("/agencies/visits", { params }),
    uploadAgencySupportingDocument: (visitLogId, file) => {
        const formData = new FormData();
        formData.append("file", file);
        return api.post(`/visits/${visitLogId}/supporting-documents`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },
    approveVisit: (visitLogId) => api.post(`/visits/${visitLogId}/verify`, { action: "APPROVE" }),
    requestCorrection: (visitLogId, payload) =>
        api.post(`/visits/${visitLogId}/verify`, { action: "REQUEST_CORRECTION", ...payload }),
    requestExtension: (visitLogId, payload) => api.post(`/visits/${visitLogId}/request-extension`, payload),
    exportReconciliation: (params) =>
        api.get("/agencies/reconciliation/export", { params, responseType: "blob" }),
};
