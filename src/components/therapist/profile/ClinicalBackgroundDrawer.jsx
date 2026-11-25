"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Drawer, DRAWER_SIZES } from "@/components/ui/Drawer";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { MultiSelectTagPicker } from "@/components/ui/MultiSelectTagPicker";
import { useRequestOptions } from "@/hooks/useRequestOptions";
import { useUpdateProfile } from "@/hooks/useTherapistProfile";
import { clinicalBackgroundSchema } from "@/lib/validators/therapistProfileEdit.schema";
import { pickChangedFields } from "@/lib/validators/pickChangedFields";

const FIELDS = ["yearsInHomeHealth", "emr"];

export function ClinicalBackgroundDrawer({ isOpen, onClose, profile, onSuccess }) {
    const [alert, setAlert] = useState(null);
    const updateProfile = useUpdateProfile();
    const { data: emrOptionData = [] } = useRequestOptions("emr");
    const emrOptions = emrOptionData.map((option) => option.value);

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(clinicalBackgroundSchema),
        mode: "onChange",
        reValidateMode: "onChange",
        defaultValues: {
            yearsInHomeHealth: profile?.yearsInHomeHealth ?? "",
            emr: profile?.emr ?? [],
        },
    });

    const onSubmit = async (data) => {
        setAlert(null);
        const payload = pickChangedFields(data, profile, FIELDS);

        if (Object.keys(payload).length === 0) {
            onSuccess?.();
            onClose();
            return;
        }

        try {
            await updateProfile.mutateAsync(payload);
            onSuccess?.();
            onClose();
        } catch (err) {
            setAlert({
                type: "error",
                message: err.response?.data?.message || "Failed to update your home health experience.",
            });
        }
    };

    return (
        <Drawer
            isOpen={isOpen}
            onClose={onClose}
            title="Edit practice details"
            description="Your home health experience and the EMR system you work in."
            size={DRAWER_SIZES.MD}
            isDismissDisabled={updateProfile.isPending}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={updateProfile.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="clinical-background-form"
                        loading={updateProfile.isPending}
                    >
                        Save Changes
                    </Button>
                </div>
            }
        >
            <form
                id="clinical-background-form"
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
            >
                {alert && (
                    <Alert
                        type={alert.type}
                        message={alert.message}
                        onClose={() => setAlert(null)}
                    />
                )}

                <Input
                    label="Years in Home Health"
                    type="number"
                    min={0}
                    max={50}
                    placeholder="e.g. 3"
                    error={errors.yearsInHomeHealth?.message}
                    helperText="Updating this sends your profile for a light re-review. You stay visible and bookable."
                    {...register("yearsInHomeHealth")}
                />

                <div>
                    <label className="mb-1.5 block text-sm font-medium text-text-main">
                        EMR Systems
                    </label>
                    <MultiSelectTagPicker
                        options={emrOptions}
                        selected={watch("emr") ?? []}
                        onAdd={(value) =>
                            setValue("emr", [...(watch("emr") ?? []), value], { shouldDirty: true })
                        }
                        onRemove={(value) =>
                            setValue("emr", (watch("emr") ?? []).filter((v) => v !== value), { shouldDirty: true })
                        }
                        placeholder="Select an EMR system..."
                        customPlaceholder="Add another EMR system..."
                        allowCustom
                        maxItems={5}
                        error={errors.emr?.message}
                    />
                    <p className="mt-1.5 text-xs text-text-muted">
                        Shown on your public profile. You can list the systems you work in, or add your own.
                    </p>
                </div>
            </form>
        </Drawer>
    );
}
