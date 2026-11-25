"use client";

import { useState } from "react";
import { MdClose, MdAdd } from "react-icons/md";

export const OTHER_OPTION_VALUE = "__other__";

/**
 * Reusable multi-select tag picker.
 * Renders a dropdown of available options + dismissible chips for selected values.
 *
 * Two optional custom-entry modes (use one):
 * - `allowCustom` shows an always-visible text input to type any value.
 * - `allowOther` adds an "Other" choice in the dropdown that reveals a text field.
 *
 * @param {object} props
 * @param {string[]} props.options - Full list of selectable values
 * @param {string[]} props.selected - Currently selected values (controlled)
 * @param {(value: string) => void} props.onAdd - Called when user picks or types a value
 * @param {(value: string) => void} props.onRemove - Called when user dismisses a chip
 * @param {string} [props.placeholder] - Dropdown placeholder text
 * @param {string} [props.error] - Validation error message
 * @param {boolean} [props.allowCustom] - Show an always-visible custom-entry input
 * @param {string} [props.customPlaceholder] - Placeholder for the allowCustom input
 * @param {boolean} [props.allowOther] - Show an "Other" option that reveals an input
 * @param {string} [props.otherPlaceholder] - Placeholder for the allowOther input
 * @param {number} [props.maxItems] - Maximum number of selected values
 */
export function MultiSelectTagPicker({
    options,
    selected,
    onAdd,
    onRemove,
    placeholder = "Add...",
    error,
    allowCustom = false,
    customPlaceholder = "Type and add...",
    allowOther = false,
    otherPlaceholder = "Please specify...",
    maxItems,
}) {
    const [draft, setDraft] = useState("");
    const [showOtherInput, setShowOtherInput] = useState(false);
    const [otherText, setOtherText] = useState("");

    const hasValue = (value) =>
        selected.some((item) => item.toLowerCase() === value.toLowerCase());

    const available = options.filter((o) => !hasValue(o));
    const atLimit = maxItems != null && selected.length >= maxItems;

    const addValue = (value) => {
        const trimmed = value.trim();
        if (!trimmed || atLimit || hasValue(trimmed)) return false;
        onAdd(trimmed);
        return true;
    };

    const handleSelectChange = (e) => {
        const value = e.target.value;
        if (!value) return;
        if (value === OTHER_OPTION_VALUE) {
            setShowOtherInput(true);
            return;
        }
        onAdd(value);
    };

    const addCustom = () => {
        if (addValue(draft)) setDraft("");
    };

    const handleCustomKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addCustom();
        }
    };

    const addOther = () => {
        if (addValue(otherText)) {
            setOtherText("");
            setShowOtherInput(false);
        }
    };

    const handleOtherKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addOther();
        }
        if (e.key === "Escape") {
            setShowOtherInput(false);
            setOtherText("");
        }
    };

    const selectDisabled = !allowOther && (available.length === 0 || atLimit);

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
                disabled={selectDisabled}
                className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-50"
            >
                <option value="">
                    {atLimit
                        ? "Maximum reached"
                        : available.length === 0 && !allowOther
                            ? "All options selected"
                            : placeholder}
                </option>
                {available.map((o) => (
                    <option key={o} value={o}>{o}</option>
                ))}
                {allowOther && !atLimit && (
                    <option value={OTHER_OPTION_VALUE}>Other</option>
                )}
            </select>

            {allowCustom && (
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleCustomKeyDown}
                        disabled={atLimit}
                        maxLength={100}
                        placeholder={atLimit ? "Maximum reached" : customPlaceholder}
                        aria-label="Add a custom value"
                        className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-50"
                    />
                    <button
                        type="button"
                        onClick={addCustom}
                        disabled={atLimit || !draft.trim()}
                        className="inline-flex items-center gap-1 px-4 h-12 rounded-lg border border-border-light text-text-main font-semibold transition-colors hover:bg-primary/5 disabled:opacity-50"
                        aria-label="Add value"
                    >
                        <MdAdd className="text-lg" />
                    </button>
                </div>
            )}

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
                            onClick={addOther}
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
