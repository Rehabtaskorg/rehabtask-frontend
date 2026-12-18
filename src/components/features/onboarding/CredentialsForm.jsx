"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MdInfoOutline, MdClose } from "react-icons/md";

import useOnboardingStore from "@/stores/onboardingStore";
import { credentialsSchema, attemptedRateWithinSessionRate, evaluationRateRequiredUnlessAssistant } from "@/lib/validators/onboarding.schema";
import { isAssistantLicenseType } from "@/lib/constants/credentials";
import { onboardingAPI } from "@/services/onboarding.api";
import OnboardingProgressBar from "@/components/therapist/OnboardingProgressBar";
import { DocumentDropzone } from "@/components/features/onboarding/DocumentDropzone";
import { US_STATES } from "@/lib/constants/credentials";
import { THERAPIST_DOCUMENT_TYPE_LABELS } from "@/lib/constants";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useOnboardingDataSync } from "@/hooks/useOnboardingDataSync";
import { usePageTitle } from "@/hooks/usePageTitle";
import { makeOnInvalid } from "@/lib/formErrors";

const MAX_LICENSE_DOCS = 5;
const ALLOWED_DOC_TYPES = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
const MAX_DOC_BYTES = 25 * 1024 * 1024;

/** States available for additional license selection, excludes already-selected ones. */
const getAvailableStates = (selectedCodes, primaryState) =>
    US_STATES.filter(
        (s) => s.code !== primaryState && !selectedCodes.includes(s.code)
    );

/**
 * Credentials form — onboarding Step 3.
 * Collects license number, primary state, NPI (optional), additional license
 * states (optional multi-select tags), rates, and license document uploads.
 */
export function CredentialsForm() {
    usePageTitle("Add Credentials");
    const router = useRouter();
    const { trackEvent } = useAnalytics();
    const { user, loading: authLoading } = useAuth();
    const { syncData } = useOnboardingDataSync();
    const {
        credentials,
        professionalProfile,
        updateCredentials,
        addLicenseDocument,
        removeLicenseDocument,
        setW9Document,
        clearW9Document,
        markStepComplete,
        setCurrentStep,
    } = useOnboardingStore();

    const [loading, setLoading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [uploadingLicenseIndex, setUploadingLicenseIndex] = useState(null);
    const [w9Uploading, setW9Uploading] = useState(false);

    // Additional license states — managed outside RHF as an array of codes
    const [additionalStates, setAdditionalStates] = useState(
        credentials.additionalLicenseStates ?? []
    );
    const [statePickerValue, setStatePickerValue] = useState("");

    const uploadedDocs = credentials.licenseDocuments;
    const w9Doc = credentials.w9Document;

    const isAssistant = isAssistantLicenseType(professionalProfile.primaryLicenseType);

    const {
        register,
        handleSubmit,
        watch,
        reset,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(
            credentialsSchema
                .omit({ licenseDocuments: true })
                .refine(...attemptedRateWithinSessionRate)
                .refine(...evaluationRateRequiredUnlessAssistant(isAssistant))
        ),
        defaultValues: {
            licenseNumber: credentials.licenseNumber,
            licenseState: credentials.licenseState,
            npiNumber: credentials.npiNumber || "",
            ratePerVisit: credentials.ratePerVisit?.toString() || "",
            attemptedVisitRate: credentials.attemptedVisitRate?.toString() || "",
            evaluationRate: credentials.evaluationRate?.toString() || "",
            travelFee: credentials.travelFee?.toString() || "",
        },
    });

    const primaryState = watch("licenseState");
    const licenseNumber = watch("licenseNumber");
    const licenseTypeLabel = professionalProfile.primaryLicenseType || "Professional";

    useEffect(() => {
        trackEvent("onboarding_step_viewed", { step: 3, step_name: "credentials" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        syncData().then((data) => {
            if (!data) return;
            const creds = data.credentials;
            reset({
                licenseNumber: creds.licenseNumber || "",
                licenseState: creds.licenseState || "",
                npiNumber: creds.npiNumber || "",
                ratePerVisit: creds.ratePerVisit?.toString() || "",
                attemptedVisitRate: creds.attemptedVisitRate?.toString() || "",
                evaluationRate: creds.evaluationRate?.toString() || "",
                travelFee: creds.travelFee?.toString() || "",
            });
            setAdditionalStates(creds.additionalLicenseStates ?? []);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleAddState = (e) => {
        const code = e.target.value;
        if (!code) return;
        setAdditionalStates((prev) => [...prev, code]);
        setStatePickerValue("");
    };

    const handleRemoveState = (code) => {
        setAdditionalStates((prev) => prev.filter((s) => s !== code));
    };

    const licenseSlotIndexes = useMemo(() => {
        const indexes = [0];
        for (let i = 1; i < MAX_LICENSE_DOCS; i += 1) {
            if (uploadedDocs[i] || uploadedDocs[i - 1]) indexes.push(i);
            else break;
        }
        return indexes;
    }, [uploadedDocs]);

    const validateUploadFile = useCallback((file) => {
        if (!file) return "No file selected.";
        if (file.size > MAX_DOC_BYTES) return `${file.name} is too large. Maximum size is 25MB.`;
        if (!ALLOWED_DOC_TYPES.includes(file.type)) {
            return `${file.name} has invalid type. Only PDF, JPEG, and PNG are allowed.`;
        }
        if (!user) return "User not authenticated. Please log in again.";
        return null;
    }, [user]);

    const handleLicenseDrop = useCallback(
        (slotIndex) => async (acceptedFiles) => {
            const file = acceptedFiles[0];
            setUploadError("");
            const validationError = validateUploadFile(file);
            if (validationError) {
                setUploadError(validationError);
                return;
            }
            if (uploadedDocs.length >= MAX_LICENSE_DOCS) {
                setUploadError(`You can only upload a maximum of ${MAX_LICENSE_DOCS} license documents.`);
                return;
            }

            setUploadingLicenseIndex(slotIndex);
            try {
                const result = await onboardingAPI.uploadDocument(file, "license", "license");
                addLicenseDocument({
                    id: result.id,
                    path: result.path,
                    fileName: result.fileName,
                    fileSize: result.fileSize,
                    documentType: result.documentType,
                    mimeType: result.mimeType,
                });
            } catch (err) {
                setUploadError(`Failed to upload ${file.name}. ${err.message}`);
            } finally {
                setUploadingLicenseIndex(null);
            }
        },
        [validateUploadFile, uploadedDocs.length, addLicenseDocument]
    );

    const handleLicenseDropRejected = useCallback(
        () => setUploadError("Invalid file type. Only PDF, JPEG, and PNG files are allowed."),
        []
    );

    const handleRemoveLicense = useCallback(
        (index) => async () => {
            setUploadError("");
            const doc = uploadedDocs[index];
            if (doc?.id) {
                try {
                    await onboardingAPI.deleteDocument(doc.id);
                } catch {
                    setUploadError(`Could not delete ${doc.fileName} from storage. Please try again.`);
                    return;
                }
            }
            removeLicenseDocument(index);
        },
        [uploadedDocs, removeLicenseDocument]
    );

    const handleW9Drop = useCallback(
        async (acceptedFiles) => {
            const file = acceptedFiles[0];
            setUploadError("");
            const validationError = validateUploadFile(file);
            if (validationError) {
                setUploadError(validationError);
                return;
            }

            setW9Uploading(true);
            try {
                const result = await onboardingAPI.uploadDocument(file, "compliance", "w9");
                setW9Document({
                    id: result.id,
                    path: result.path,
                    fileName: result.fileName,
                    fileSize: result.fileSize,
                    documentType: result.documentType,
                    mimeType: result.mimeType,
                });
            } catch (err) {
                setUploadError(`Failed to upload ${file.name}. ${err.message}`);
            } finally {
                setW9Uploading(false);
            }
        },
        [validateUploadFile, setW9Document]
    );

    const handleRemoveW9 = async () => {
        setUploadError("");
        if (w9Doc?.id) {
            try {
                await onboardingAPI.deleteDocument(w9Doc.id);
            } catch {
                setUploadError(`Could not delete ${w9Doc.fileName} from storage. Please try again.`);
                return;
            }
        }
        clearW9Document();
    };

    const onInvalid = makeOnInvalid(setUploadError);

    const onSubmit = async (data) => {
        setLoading(true);
        setUploadError("");

        try {
            if (uploadedDocs.length === 0) {
                setUploadError("Please upload at least one license document");
                return;
            }

            const payload = {
                licenseNumber: data.licenseNumber,
                licenseState: data.licenseState,
                npiNumber: data.npiNumber || null,
                additionalLicenseStates: additionalStates,
                ratePerVisit: data.ratePerVisit,
                attemptedVisitRate: data.attemptedVisitRate,
                evaluationRate: data.evaluationRate,
                ...(data.travelFee != null && { travelFee: data.travelFee }),
                licenseDocuments: uploadedDocs.map((doc) => ({
                    path: doc.path,
                    fileName: doc.fileName,
                    fileSize: doc.fileSize,
                    documentType: doc.documentType,
                    mimeType: doc.mimeType,
                })),
                ...(w9Doc && {
                    w9Document: {
                        path: w9Doc.path,
                        fileName: w9Doc.fileName,
                        fileSize: w9Doc.fileSize,
                        documentType: w9Doc.documentType,
                        mimeType: w9Doc.mimeType,
                    },
                }),
            };

            await onboardingAPI.saveCredentials(payload);

            updateCredentials({
                licenseNumber: data.licenseNumber,
                licenseState: data.licenseState,
                npiNumber: data.npiNumber || null,
                additionalLicenseStates: additionalStates,
            });

            trackEvent("onboarding_step_completed", {
                step: 3,
                step_name: "credentials",
            });
            markStepComplete(3);
            setCurrentStep(4);
            router.push("/therapist/onboarding/availability");
        } catch (error) {
            setUploadError(
                error.response?.data?.message || "Failed to save credentials. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const isUploading = uploadingLicenseIndex != null || w9Uploading;

    return (
        <div className="min-h-screen bg-background-light py-10 px-4">
            <div className="max-w-4xl mx-auto">
                <OnboardingProgressBar />

                <header className="mb-8 px-4">
                    <h1 className="text-text-main text-[28px] font-bold leading-tight mb-2">
                        Professional Credentials
                    </h1>
                    <p className="text-text-muted text-base font-normal leading-normal">
                        Add your license details. We verify your credentials to ensure patient safety.
                    </p>
                </header>

                <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
                    <div className="bg-card-light border border-border-light rounded-xl p-8 space-y-6 shadow-sm">

                        {/* Section 1 — License Number + State */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    License Number <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    {...register("licenseNumber")}
                                    placeholder="e.g. 123456789"
                                    className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                />
                                {errors.licenseNumber && (
                                    <p className="text-red-500 text-sm">{errors.licenseNumber.message}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    State of Licensure <span className="text-red-500">*</span>
                                </label>
                                <select
                                    {...register("licenseState")}
                                    className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                >
                                    <option value="">Select State</option>
                                    {US_STATES.map((state) => (
                                        <option key={state.code} value={state.code}>
                                            {state.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.licenseState && (
                                    <p className="text-red-500 text-sm">{errors.licenseState.message}</p>
                                )}
                            </div>
                        </div>

                        {/* Section 2 — NPI Number */}
                        <div className="flex flex-col gap-2">
                            <label className="text-text-main text-sm font-semibold flex items-center gap-1.5">
                                NPI Number{" "}
                                <span className="text-text-muted font-normal">(optional)</span>
                                <span
                                    title="Your 10-digit National Provider Identifier. Used for insurance billing and identity verification."
                                    className="cursor-help text-text-muted hover:text-primary transition-colors"
                                    aria-label="NPI Number information"
                                >
                                    <MdInfoOutline className="text-base" />
                                </span>
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={10}
                                {...register("npiNumber")}
                                placeholder="e.g. 1234567890"
                                className="w-full md:w-1/2 px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                            />
                            <p className="text-xs text-text-muted">
                                Your 10-digit National Provider Identifier. Used for insurance billing and identity verification.
                            </p>
                            {errors.npiNumber && (
                                <p className="text-red-500 text-sm">{errors.npiNumber.message}</p>
                            )}
                        </div>

                        {/* Section 3 — Additional License States */}
                        <div className="flex flex-col gap-2">
                            <label className="text-text-main text-sm font-semibold">
                                Additional States Licensed In{" "}
                                <span className="text-text-muted font-normal">(optional)</span>
                            </label>
                            <p className="text-xs text-text-muted">
                                Select any other states where you hold an active therapy license.
                            </p>

                            {/* Selected state chips */}
                            {additionalStates.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-1">
                                    {additionalStates.map((code) => {
                                        const state = US_STATES.find((s) => s.code === code);
                                        return (
                                            <span
                                                key={code}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold"
                                            >
                                                {state?.name ?? code}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveState(code)}
                                                    className="hover:text-primary/70 transition-colors"
                                                    aria-label={`Remove ${state?.name ?? code}`}
                                                >
                                                    <MdClose className="text-sm" />
                                                </button>
                                            </span>
                                        );
                                    })}
                                </div>
                            )}

                            <select
                                value={statePickerValue}
                                onChange={handleAddState}
                                className="w-full md:w-1/2 px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                            >
                                <option value="">Add a state...</option>
                                {getAvailableStates(additionalStates, primaryState).map((s) => (
                                    <option key={s.code} value={s.code}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Section 4 — Rates (2-column grid) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    Rate per Visit <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none">
                                        $
                                    </span>
                                    <input
                                        type="number"
                                        min="0"
                                        max="10000"
                                        step="0.01"
                                        {...register("ratePerVisit")}
                                        placeholder="85.00"
                                        className="w-full pl-8 pr-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                {errors.ratePerVisit && <p className="text-red-500 text-sm">{errors.ratePerVisit.message}</p>}
                                <p className="text-xs text-text-muted">
                                    Your standard rate per session. This will pre-fill your offers and show on your profile. You can adjust per offer.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    Attempted Visit Rate <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none">
                                        $
                                    </span>
                                    <input
                                        type="number"
                                        min="0"
                                        max="10000"
                                        step="0.01"
                                        {...register("attemptedVisitRate")}
                                        placeholder="40.00"
                                        className="w-full pl-8 pr-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                {errors.attemptedVisitRate && (
                                    <p className="text-red-500 text-sm">{errors.attemptedVisitRate.message}</p>
                                )}
                                <p className="text-xs text-text-muted">
                                    Charged when you arrive but the patient isn&apos;t home. Enter $0 if you don&apos;t charge for no-shows. Must be less than or equal to your session rate.
                                </p>
                            </div>
                        </div>

                        {/* Section 4b — Evaluation Rate + Travel Fee */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    Evaluation Rate{" "}
                                    {isAssistant ? (
                                        <span className="text-text-muted font-normal text-sm">(optional)</span>
                                    ) : (
                                        <span className="text-red-500">*</span>
                                    )}
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none">$</span>
                                    <input
                                        type="number"
                                        min="0"
                                        max="10000"
                                        step="0.01"
                                        {...register("evaluationRate")}
                                        placeholder="120.00"
                                        className="w-full pl-8 pr-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <p className="text-xs text-text-muted">Your rate for initial evaluations. Leave blank if same as session rate.</p>
                                {errors.evaluationRate && <p className="text-red-500 text-sm">{errors.evaluationRate.message}</p>}
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-text-main text-sm font-semibold">
                                    Travel Fee{" "}
                                    <span className="text-text-muted font-normal">(optional)</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none">$</span>
                                    <input
                                        type="number"
                                        min="0"
                                        max="500"
                                        step="0.01"
                                        {...register("travelFee")}
                                        placeholder="15.00"
                                        className="w-full pl-8 pr-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <p className="text-xs text-text-muted">Additional charge per visit for travel. Max $500. Leave blank if you don&apos;t charge for travel.</p>
                                {errors.travelFee && <p className="text-red-500 text-sm">{errors.travelFee.message}</p>}
                            </div>
                        </div>

                        {/* Section 5 — Separate license document fields */}
                        <div className="space-y-6 pt-2">
                            {licenseSlotIndexes.map((slotIndex) => {
                                const isPrimary = slotIndex === 0;
                                const label = isPrimary
                                    ? THERAPIST_DOCUMENT_TYPE_LABELS.license
                                    : slotIndex === 1
                                        ? "Additional License Certificate"
                                        : `Additional License Certificate (${slotIndex})`;

                                const uploadedDoc = uploadedDocs[slotIndex] || null;
                                const documentTitle = uploadedDoc
                                    ? [`${licenseTypeLabel} License`, primaryState].filter(Boolean).join(" – ")
                                    : undefined;
                                const documentMeta = uploadedDoc && licenseNumber
                                    ? `License #${licenseNumber}`
                                    : undefined;

                                return (
                                    <DocumentDropzone
                                        key={`license-slot-${slotIndex}`}
                                        label={label}
                                        required={isPrimary}
                                        helperText={
                                            isPrimary
                                                ? "Upload a clear photo or PDF of your active professional license."
                                                : "Optional — add another state license or renewal certificate if needed."
                                        }
                                        document={uploadedDoc}
                                        documentTitle={documentTitle}
                                        documentMeta={documentMeta}
                                        uploading={uploadingLicenseIndex === slotIndex}
                                        disabled={authLoading || isUploading}
                                        onDrop={handleLicenseDrop(slotIndex)}
                                        onDropRejected={handleLicenseDropRejected}
                                        onRemove={handleRemoveLicense(slotIndex)}
                                    />
                                );
                            })}

                            <DocumentDropzone
                                label={THERAPIST_DOCUMENT_TYPE_LABELS.w9}
                                helperText={
                                    <>
                                        Required for payment processing. You can upload it now or provide it later.{" "}
                                        <a
                                            href="https://www.irs.gov/pub/irs-pdf/fw9.pdf"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary underline"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            Download blank W-9
                                        </a>
                                    </>
                                }
                                document={w9Doc}
                                uploading={w9Uploading}
                                disabled={authLoading || isUploading}
                                onDrop={handleW9Drop}
                                onDropRejected={handleLicenseDropRejected}
                                onRemove={handleRemoveW9}
                            />

                            {uploadError && <p className="text-red-500 text-sm">{uploadError}</p>}
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-6 border-t border-border-light">
                            <button
                                type="button"
                                onClick={() => router.push("/therapist/onboarding/profile")}
                                className="flex items-center gap-2 px-6 py-3 rounded-lg border border-border-light text-text-main font-semibold hover:bg-muted-light transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back
                            </button>

                            <button
                                type="submit"
                                disabled={loading || isUploading}
                                className="bg-primary text-white px-8 py-3 rounded-lg font-bold hover:brightness-95 transition-all shadow-md shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? "Saving..." : "Save & Continue"}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
