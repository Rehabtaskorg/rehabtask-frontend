import { api } from "@/lib/api";

export const therapistsPublicApi = {
    searchTherapists: async (params) => {
        const cleanParams = {};
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                cleanParams[key] = value;
            }
        });
        return api.get("/therapists/search", { params: cleanParams });
    },
    getTherapistProfile: async (therapistId) => {
        return api.get(`/therapists/${therapistId}`);
    },
    getTherapistReviews: async (therapistId, page = 1, limit = 10) => {
        return api.get(`/therapists/${therapistId}/reviews`, { params: { page, limit } });
    },
    getDocumentUrl: async (therapistId, documentId) => {
        return api.get(`/therapists/${therapistId}/documents/${documentId}`);
    },
};