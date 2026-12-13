"use client";

import { useRequestOptions } from "@/hooks/useRequestOptions";
import { MultiSelectTagPicker } from "@/components/ui/MultiSelectTagPicker";

const MAX_EMR_SYSTEMS = 5;

export function EmrMultiSelect({
    value,
    onChange,
    error,
    label = "EMR Systems",
    labelClassName = "mb-1.5 block text-sm font-medium text-text-main",
    helperText,
    placeholder = "Select an EMR system...",
    customPlaceholder = "Add another EMR system...",
}) {
    const { data: optionData = [] } = useRequestOptions("emr");
    const options = optionData.map((option) => option.value);

    const selected = value ?? [];

    return (
        <div>
            {label && <label className={labelClassName}>{label}</label>}
            <MultiSelectTagPicker
                options={options}
                selected={selected}
                onAdd={(item) => onChange([...selected, item])}
                onRemove={(item) => onChange(selected.filter((v) => v !== item))}
                placeholder={placeholder}
                customPlaceholder={customPlaceholder}
                allowCustom
                maxItems={MAX_EMR_SYSTEMS}
                error={error}
            />
            {helperText && <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>}
        </div>
    );
}
