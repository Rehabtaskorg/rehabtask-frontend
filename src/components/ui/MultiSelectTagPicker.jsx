"use client";

import { useState } from "react";
import { MdClose, MdAdd } from "react-icons/md";

/**
 * Reusable multi-select tag picker.
 * Renders a dropdown of available options + dismissible chips for selected values.
 * With `allowCustom`, values not in `options` can be typed in and added.
 *
 * @param {object} props
 * @param {string[]} props.options - Full list of selectable values
 * @param {string[]} props.selected - Currently selected values (controlled)
 * @param {(value: string) => void} props.onAdd - Called when user picks or types a value
 * @param {(value: string) => void} props.onRemove - Called when user dismisses a chip
 * @param {string} [props.placeholder] - Dropdown placeholder text
 * @param {string} [props.error] - Validation error message
 * @param {boolean} [props.allowCustom] - Allow typing values not in `options`
 * @param {string} [props.customPlaceholder] - Placeholder for the custom-entry input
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
    maxItems,
}) {
    const [draft, setDraft] = useState("");

    const hasValue = (value) =>
        selected.some((item) => item.toLowerCase() === value.toLowerCase());

    const available = options.filter((o) => !hasValue(o));
    const atLimit = maxItems != null && selected.length >= maxItems;

    const addCustom = () => {
        const value = draft.trim();
        if (!value || atLimit || hasValue(value)) return;
        onAdd(value);
        setDraft("");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addCustom();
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
                onChange={(e) => { if (e.target.value) onAdd(e.target.value); }}
                disabled={available.length === 0 || atLimit}
                className="w-full px-4 py-3 h-12 rounded-lg border border-border-light bg-input-light text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all disabled:opacity-50"
            >
                <option value="">
                    {atLimit
                        ? "Maximum reached"
                        : available.length === 0
                            ? "All options selected"
                            : placeholder}
                </option>
                {available.map((o) => (
                    <option key={o} value={o}>{o}</option>
                ))}
            </select>

            {allowCustom && (
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleKeyDown}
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

            {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
    );
}
