"use client";

import { useState } from "react";
import { MdClose } from "react-icons/md";

export const OTHER_OPTION_VALUE = "__other__";

/**
 * Reusable multi-select tag picker.
 * Renders a dropdown of available options + dismissible chips for selected values.
 * When allowOther is true, an "Other" choice reveals a text field for custom values.
 *
 * @param {object} props
 * @param {string[]} props.options - Full list of selectable values
 * @param {string[]} props.selected - Currently selected values (controlled)
 * @param {(value: string) => void} props.onAdd - Called when user picks or types a value
 * @param {(value: string) => void} props.onRemove - Called when user dismisses a chip
 * @param {string} [props.placeholder] - Dropdown placeholder text
 * @param {string} [props.error] - Validation error message
 * @param {boolean} [props.allowOther=false] - Show "Other" with a free-text input
 * @param {string} [props.otherPlaceholder="Please specify..."]
 */
export function MultiSelectTagPicker({
    options,
    selected,
    onAdd,
    onRemove,
    placeholder = "Add...",
    error,
    allowOther = false,
    otherPlaceholder = "Please specify...",
}) {
    const [showOtherInput, setShowOtherInput] = useState(false);
    const [otherText, setOtherText] = useState("");

    const available = options.filter((o) => !selected.includes(o));

    const handleSelectChange = (e) => {
        const value = e.target.value;
        if (!value) return;
        if (value === OTHER_OPTION_VALUE) {
            setShowOtherInput(true);
            return;
        }
        onAdd(value);
    };

    const handleAddOther = () => {
        const trimmed = otherText.trim();
        if (!trimmed) return;
        if (!selected.includes(trimmed)) onAdd(trimmed);
        setOtherText("");
        setShowOtherInput(false);
    };

    const handleOtherKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAddOther();
        }
        if (e.key === "Escape") {
            setShowOtherInput(false);
            setOtherText("");
        }
    };

    return (
        <div className="flex flex-col gap-2">
            {selected.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {selected.map((value) => (
                        <span
                            key={value}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold"
                        >
                            {value}
                            <button
                                type="button"
                                onClick={() => onRemove(value)}
                                className="hover:text-primary/70 transition-colors"
                                aria-label={`Remove ${value}`}
                            >
                                <MdClose className="text-sm" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            <select
                value=""
                onChange={handleSelectChange}
                disabled={!allowOther && available.length === 0}
                className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-50"
            >
                <option value="">
                    {!allowOther && available.length === 0 ? "All options selected" : placeholder}
                </option>
                {available.map((o) => (
                    <option key={o} value={o}>{o}</option>
                ))}
                {allowOther && (
                    <option value={OTHER_OPTION_VALUE}>Other</option>
                )}
            </select>

            {allowOther && showOtherInput && (
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        type="text"
                        value={otherText}
                        onChange={(e) => setOtherText(e.target.value)}
                        onKeyDown={handleOtherKeyDown}
                        placeholder={otherPlaceholder}
                        maxLength={100}
                        autoFocus
                        className="flex-1 px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={handleAddOther}
                            disabled={!otherText.trim()}
                            className="px-4 h-12 rounded-lg bg-primary text-white text-sm font-bold hover:brightness-95 disabled:opacity-50 transition-all"
                        >
                            Add
                        </button>
                        <button
                            type="button"
                            onClick={() => { setShowOtherInput(false); setOtherText(""); }}
                            className="px-4 h-12 rounded-lg border border-border-light text-text-muted text-sm font-bold hover:text-text-main transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
    );
}
