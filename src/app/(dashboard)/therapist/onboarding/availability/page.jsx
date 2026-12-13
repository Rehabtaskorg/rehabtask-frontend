"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useAnalytics } from "@/hooks/useAnalytics";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { LuCalendar, LuPlus, LuX, LuMapPin } from "react-icons/lu";
import { MdEdit, MdDelete, MdLocationOn } from "react-icons/md";

import useOnboardingStore from "@/stores/onboardingStore";
import { availabilitySchema } from "@/lib/validators/onboarding.schema";
import { onboardingAPI } from "@/services/onboarding.api";
import { useOnboardingDataSync } from "@/hooks/useOnboardingDataSync";
import OnboardingProgressBar from "@/components/therapist/OnboardingProgressBar";
import WorkAreaFormModal from "@/components/therapist/profile/WorkAreaFormModal";

import { APIProvider } from "@vis.gl/react-google-maps";
import DatePicker from "react-datepicker";
import { toUtcDateOnlyISO } from "@/utils/dates";
import { parse, format } from "date-fns";
import "react-datepicker/dist/react-datepicker.css";
import { usePageTitle } from "@/hooks/usePageTitle";
import { logger } from "@/lib/logger";
import { makeOnInvalid } from "@/lib/formErrors";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
};

export default function AvailabilityPage() {
    usePageTitle("Set Availability");
    const router = useRouter();
    const { trackEvent } = useAnalytics();
    const { syncData } = useOnboardingDataSync();

    useEffect(() => {
        trackEvent("onboarding_step_viewed", { step: 4, step_name: "availability" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        syncData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const {
        availability,
        toggleDayAvailability,
        addTimeBlock,
        removeTimeBlock,
        updateTimeBlock,
        applyScheduleToWeekdays,
        applyScheduleToAllDays,
        updateAvailability,
        addWorkArea,
        updateWorkArea,
        removeWorkArea,
        markStepComplete,
        setCurrentStep,
    } = useOnboardingStore();

    const [validationError, setValidationError] = useState("");
    const [loading, setLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingIndex, setEditingIndex] = useState(null);

    const defaultValues = useMemo(() => availability, [availability]);

    const { handleSubmit, control, setValue, watch, formState: { errors }, clearErrors } = useForm({
        resolver: zodResolver(availabilitySchema),
        defaultValues,
    });

    // Keep RHF form in sync with store changes
    useEffect(() => {
        Object.keys(availability).forEach((key) => {
            setValue(key, availability[key]);
        });
    }, [availability, setValue]);


    const formData = watch();

    const onInvalid = makeOnInvalid(setValidationError);

    const onSubmit = async (data) => {
        setValidationError("");
        setLoading(true);

        try {
            await onboardingAPI.saveAvailability({
                schedule: data.schedule,
                availableFrom: data.availableFrom || null,
                caseloadCapacity: data.caseloadCapacity ? Number(data.caseloadCapacity) : null,
                workAreas: data.workAreas,
            });

            updateAvailability(data);

            trackEvent("onboarding_step_completed", { step: 4, step_name: "availability" });
            markStepComplete(4);
            setCurrentStep(5);
            router.push("/therapist/onboarding/insurance");
        } catch (error) {
            logger.error("Failed to save availability:", error);
            setValidationError(error.message || "Failed to save availability. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleModalSave = (area) => {
        if (editingIndex !== null) {
            updateWorkArea(editingIndex, area);
            setValue("workAreas", availability.workAreas.map((wa, i) => i === editingIndex ? area : wa));
        } else {
            addWorkArea(area);
            setValue("workAreas", [...availability.workAreas, area]);
        }
        clearErrors("workAreas");
        setEditingIndex(null);
    };

    const handleRemoveWorkArea = (index) => {
        removeWorkArea(index);
        setValue("workAreas", availability.workAreas.filter((_, i) => i !== index));
    };

    const parseTimeString = (timeStr) => {
        if (!timeStr) return null;
        return parse(timeStr, "HH:mm", new Date());
    };

    const handleToggleDay = (day) => {
        toggleDayAvailability(day);
        setValidationError("");
        clearErrors("schedule");
    }

    return (
        <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
            <div className="min-h-screen bg-background-light  py-10 px-4">
                <div className="max-w-6xl mx-auto">
                    <OnboardingProgressBar />

                    <header className="mb-8 px-4">
                        <h1 className="text-text-main text-4xl font-black leading-tight tracking-[-0.033em] mb-2">
                            Set Your Availability & Reach
                        </h1>
                        <p className="text-text-muted text-lg font-normal leading-normal max-w-2xl">
                            Define when you&apos;re available and how far you&apos;re willing to travel to treat patients.
                        </p>
                    </header>

                    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="flex flex-col gap-8">
                        {/* Grid wrapper for side-by-side layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Weekly Schedule - Takes 2 columns */}
                            <div className="lg:col-span-2">
                                <div className="bg-card-light  border border-border-light  rounded-xl p-6 md:p-8 flex flex-col gap-6 shadow-sm">
                                    <div className="flex justify-between items-center border-b border-border-light  pb-6">
                                        <h3 className="text-xl font-bold text-text-main  flex items-center gap-2">
                                            <LuCalendar size={20} className="text-primary" />
                                            Weekly Schedule
                                        </h3>
                                    </div>

                                    <div className="flex flex-col gap-4">
                                        {/* Show validation error for schedule */}
                                        {(errors.schedule || validationError) && (
                                            <p className="text-red-500 text-sm">
                                                {errors.schedule?.message ||
                                                    validationError ||
                                                    "Please enable at least one day of availability"}
                                            </p>
                                        )}

                                        {DAYS.map((day) => {
                                            const dayData = formData.schedule[day];
                                            const isEnabled = dayData?.enabled || false;

                                            return (
                                                <div
                                                    key={day}
                                                    className={`flex flex-col gap-4 p-4 rounded-xl border transition-all ${isEnabled
                                                        ? "bg-primary/5 border-primary/20"
                                                        : "bg-muted-light  border-border-light "
                                                        }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span
                                                            className={`font-semibold text-base ${isEnabled
                                                                ? "text-primary"
                                                                : "text-text-muted "
                                                                }`}
                                                        >
                                                            {DAY_LABELS[day]}
                                                        </span>
                                                        <label className="relative inline-flex items-center cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={isEnabled}
                                                                onChange={() => handleToggleDay(day)}
                                                                className="sr-only peer"
                                                            />
                                                            <div className="w-11 h-6 bg-gray-200  peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                                        </label>
                                                    </div>

                                                    {isEnabled && (
                                                        <div className="flex flex-col gap-3">
                                                            {dayData.timeBlocks.map((_block, index) => (
                                                                <div key={index} className="flex flex-col gap-1">
                                                                  <div className="flex items-center gap-3">
                                                                    {/* Start Time */}
                                                                    <Controller
                                                                        name={`schedule.${day}.timeBlocks.${index}.startTime`}
                                                                        control={control}
                                                                        render={({ field }) => (
                                                                            <DatePicker
                                                                                selected={parseTimeString(
                                                                                    field.value
                                                                                )}
                                                                                onChange={(date) => {
                                                                                    const timeString = format(
                                                                                        date,
                                                                                        "HH:mm"
                                                                                    );
                                                                                    field.onChange(timeString);
                                                                                    updateTimeBlock(day, index, {
                                                                                        ...dayData.timeBlocks[index],
                                                                                        startTime: timeString,
                                                                                    });
                                                                                }}
                                                                                showTimeSelect
                                                                                showTimeSelectOnly
                                                                                timeIntervals={15}
                                                                                timeCaption="Time"
                                                                                dateFormat="hh:mm aa"
                                                                                className="flex-1 bg-input-light  border border-border-light  rounded-lg px-3 py-2 text-text-main  text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                            />
                                                                        )}
                                                                    />

                                                                    <span className="text-text-muted  text-sm">
                                                                        to
                                                                    </span>

                                                                    {/* End Time */}
                                                                    <Controller
                                                                        name={`schedule.${day}.timeBlocks.${index}.endTime`}
                                                                        control={control}
                                                                        render={({ field }) => (
                                                                            <DatePicker
                                                                                selected={parseTimeString(
                                                                                    field.value
                                                                                )}
                                                                                onChange={(date) => {
                                                                                    const timeString = format(
                                                                                        date,
                                                                                        "HH:mm"
                                                                                    );
                                                                                    field.onChange(timeString);
                                                                                    updateTimeBlock(day, index, {
                                                                                        ...dayData.timeBlocks[index],
                                                                                        endTime: timeString,
                                                                                    });
                                                                                }}
                                                                                showTimeSelect
                                                                                showTimeSelectOnly
                                                                                timeIntervals={15}
                                                                                timeCaption="Time"
                                                                                dateFormat="hh:mm aa"
                                                                                className="flex-1 bg-input-light  border border-border-light  rounded-lg px-3 py-2 text-text-main  text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                                                            />
                                                                        )}
                                                                    />

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeTimeBlock(day, index)}
                                                                        className="text-text-muted  hover:text-red-500  transition-colors p-1"
                                                                    >
                                                                        <LuX size={20} />
                                                                    </button>
                                                                  </div>
                                                                  {(errors.schedule?.[day]?.timeBlocks?.[index]?.endTime ||
                                                                      errors.schedule?.[day]?.timeBlocks?.[index]?.startTime) && (
                                                                      <p className="text-red-500 text-sm">
                                                                          {errors.schedule[day].timeBlocks[index].endTime?.message ||
                                                                              errors.schedule[day].timeBlocks[index].startTime?.message}
                                                                      </p>
                                                                  )}
                                                                </div>
                                                            ))}
                                                            {errors.schedule?.[day]?.timeBlocks?.message && (
                                                                <p className="text-red-500 text-sm">
                                                                    {errors.schedule[day].timeBlocks.message}
                                                                </p>
                                                            )}

                                                            <button
                                                                type="button"
                                                                onClick={() => addTimeBlock(day)}
                                                                className="flex items-center gap-2 text-sm text-primary font-semibold hover:text-blue-600  mt-1 self-start py-1 px-2 rounded hover:bg-primary/10 transition-colors"
                                                            >
                                                                <LuPlus size={16} />
                                                                Add time block
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Preset buttons */}
                                    <div className="flex gap-3 flex-wrap">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                applyScheduleToWeekdays();
                                                setValidationError("");
                                                clearErrors("schedule");
                                            }}
                                            className="text-sm font-semibold text-primary hover:text-text-main  border border-primary/20 hover:border-primary hover:bg-primary/10 rounded-lg px-4 py-2 transition-all"
                                        >
                                            Apply to weekdays
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                applyScheduleToAllDays();
                                                setValidationError("");
                                                clearErrors("schedule");
                                            }}
                                            className="text-sm font-semibold text-primary hover:text-text-main  border border-primary/20 hover:border-primary hover:bg-primary/10 rounded-lg px-4 py-2 transition-all"
                                        >
                                            Apply to all days
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Work Areas - Takes 1 column */}
                            <div className="flex flex-col gap-6">
                                <div className="bg-card-light  border border-border-light  rounded-xl p-6 flex flex-col gap-6 shadow-sm">
                                    <div className="flex justify-between items-center">
                                        <h3 className="text-xl font-bold text-text-main  flex items-center gap-2">
                                            <LuMapPin size={20} className="text-primary" />
                                            Work Areas
                                        </h3>
                                        <span className="text-xs text-text-muted font-medium">
                                            {formData.workAreas?.length || 0} added
                                        </span>
                                    </div>

                                    {errors.workAreas && (
                                        <p className="text-red-500 text-sm">
                                            {errors.workAreas.message || errors.workAreas.root?.message}
                                        </p>
                                    )}

                                    {/* Work areas list */}
                                    <div className="flex flex-col gap-3">
                                        {(formData.workAreas || []).map((area, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center justify-between p-3 rounded-lg border border-border-light  bg-muted-light "
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <MdLocationOn className="text-primary shrink-0" />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium text-text-main  truncate">
                                                            {area.city}, {area.state}
                                                        </p>
                                                        <p className="text-xs text-text-muted">
                                                            {area.zipCode ? `ZIP ${area.zipCode}` : area.state}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingIndex(index);
                                                            setModalOpen(true);
                                                        }}
                                                        className="p-1.5 rounded-lg text-text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                                                    >
                                                        <MdEdit size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveWorkArea(index)}
                                                        className="p-1.5 rounded-lg text-text-muted hover:text-red-500 hover:bg-red-50  transition-colors"
                                                    >
                                                        <MdDelete size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}

                                        {(!formData.workAreas || formData.workAreas.length === 0) && (
                                            <p className="text-sm text-text-muted text-center py-4">
                                                No work areas added yet. Add at least one to continue.
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingIndex(null);
                                            setModalOpen(true);
                                        }}
                                        className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border-2 border-dashed border-primary/30 text-primary text-sm font-semibold hover:bg-primary/5 hover:border-primary/50 transition-all"
                                    >
                                        <LuPlus size={16} />
                                        Add Work Area
                                    </button>
                                </div>

                                {/* Availability Start Date + Caseload */}
                                <div className="bg-card-light border border-border-light rounded-xl p-6 flex flex-col gap-5 shadow-sm">
                                    <h3 className="text-base font-bold text-text-main">Capacity</h3>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-text-main text-sm font-semibold">
                                            Available From{" "}
                                            <span className="text-text-muted font-normal">(optional)</span>
                                        </label>
                                        <Controller
                                            name="availableFrom"
                                            control={control}
                                            render={({ field }) => (
                                                <DatePicker
                                                    selected={field.value ? new Date(field.value) : null}
                                                    onChange={(date) => {
                                                        const iso = toUtcDateOnlyISO(date);
                                                        field.onChange(iso);
                                                        updateAvailability({ availableFrom: iso });
                                                    }}
                                                    minDate={new Date()}
                                                    dateFormat="MMM d, yyyy"
                                                    placeholderText="Select start date"
                                                    className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
                                                />
                                            )}
                                        />
                                        <p className="text-xs text-text-muted">Leave blank if available immediately.</p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-text-main text-sm font-semibold">
                                            Max Patients / Week{" "}
                                            <span className="text-text-muted font-normal">(optional)</span>
                                        </label>
                                        <Controller
                                            name="caseloadCapacity"
                                            control={control}
                                            render={({ field }) => (
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="999"
                                                    value={field.value ?? ""}
                                                    onChange={(e) => {
                                                        const val = e.target.value === "" ? null : Number(e.target.value);
                                                        field.onChange(val);
                                                        updateAvailability({ caseloadCapacity: val });
                                                    }}
                                                    placeholder="e.g. 10"
                                                    className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
                                                />
                                            )}
                                        />
                                        {errors.caseloadCapacity && (
                                            <p className="text-red-500 text-sm">{errors.caseloadCapacity.message}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Preview Card */}
                                <div className="bg-primary/5 border border-primary/10 p-6 rounded-xl">
                                    <h3 className="text-sm font-bold text-primary mb-2 flex items-center gap-2">
                                        <LuMapPin size={14} />
                                        Marketplace Preview
                                    </h3>
                                    <p className="text-xs text-primary/80 leading-relaxed">
                                        Patients will see your availability and work areas when searching for therapists in their area.
                                    </p>
                                </div>
                            </div>

                        </div>

                        {/* Navigation */}
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-border-light ">
                            <button
                                type="button"
                                onClick={() => router.push("/therapist/onboarding/credentials")}
                                className="w-full sm:w-auto flex items-center gap-2 px-8 h-12 text-text-muted  font-bold hover:text-text-main  transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M10 19l-7-7m0 0l7-7m-7 7h18"
                                    />
                                </svg>
                                Back to Credentials
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full sm:w-auto px-10 h-12 bg-primary text-white font-bold rounded-lg shadow-lg shadow-primary/20 hover:brightness-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? "Saving..." : "Save & Continue"}
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                                    />
                                </svg>
                            </button>
                        </div>
                    </form>

                    <WorkAreaFormModal
                        isOpen={modalOpen}
                        onClose={() => { setModalOpen(false); setEditingIndex(null); }}
                        workArea={editingIndex !== null ? formData.workAreas?.[editingIndex] : null}
                        onSave={handleModalSave}
                    />
                </div>
            </div>
        </APIProvider>
    );
}