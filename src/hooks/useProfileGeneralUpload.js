"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DOCUMENT_MIME_TYPES, PROFILE_GENERAL_DOCUMENT_MAX } from "@/lib/constants";

/**
 * Shared "Upload" control for general profile documents (therapist + customer).
 *
 * @param {{
 *   uploadFn: (file: File) => Promise<unknown>,
 *   invalidateKey: unknown[],
 *   maxCount?: number,
 *   currentGeneralCount?: number,
 * }} options
 */
export function useProfileGeneralUpload({
    uploadFn,
    invalidateKey,
    maxCount = PROFILE_GENERAL_DOCUMENT_MAX,
    currentGeneralCount = 0,
}) {
    const queryClient = useQueryClient();
    const inputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);

    const openPicker = () => {
        setError(null);
        if (currentGeneralCount >= maxCount) {
            setError(`You can upload up to ${maxCount} general documents.`);
            return;
        }
        inputRef.current?.click();
    };

    const handleFileChange = useCallback(async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        if (!DOCUMENT_MIME_TYPES.includes(file.type)) {
            setError("Invalid file type. Only PDF, JPG, or PNG are allowed.");
            return;
        }

        setUploading(true);
        setError(null);
        try {
            await uploadFn(file);
            await queryClient.invalidateQueries({ queryKey: invalidateKey });
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Couldn't upload the document.");
        } finally {
            setUploading(false);
        }
    }, [uploadFn, invalidateKey, queryClient]);

    return {
        inputRef,
        uploading,
        error,
        clearError: () => setError(null),
        openPicker,
        handleFileChange,
        accept: DOCUMENT_MIME_TYPES.join(","),
        atLimit: currentGeneralCount >= maxCount,
    };
}
