import { api } from "@/lib/api";

export const therapistApi = {
    getProfile: () => api.get("/therapist/profile"),
    updateProfile: (data) => api.put('/therapist/profile', data),
    updateWorkAreas: (workAreas) => api.put('/therapist/work-areas', { workAreas }),
    updateAvailability: (schedule) => api.put('/therapist/availability', { schedule }),
    updateAttributes: (data) => api.put('/therapist/attributes', data),
    /** General (misc) document from the profile Documents card. */
    uploadProfileDocument: (file) => {
        const formData = new FormData();
        formData.append("file", file);
        return api.post("/therapist/profile/documents", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },
};