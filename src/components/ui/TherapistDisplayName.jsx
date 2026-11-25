import { getTherapistTitleAcronym } from "@/lib/constants";

/**
 * Renders a therapist name with a colored discipline acronym, e.g.
 * "Sarah Chen, <blue>PT</blue>" — matching the search-card mock.
 *
 * Use `formatTherapistDisplayName` for plain-string contexts (aria-labels,
 * `<option>`, alt text). Use this component wherever the name is visible UI.
 *
 * @param {Object} props
 * @param {string|null|undefined} props.fullName
 * @param {string|null|undefined} [props.licenseType] - primaryLicenseType or licenseType
 * @param {string} [props.className] - Classes for the outer wrapper (inherit bold/size from parent via empty default)
 * @param {string} [props.nameClassName] - Classes for the name portion
 * @param {string} [props.acronymClassName] - Override acronym color (default sky blue)
 * @param {string} [props.fallback="Therapist"]
 */
export function TherapistDisplayName({
    fullName,
    licenseType,
    className = "",
    nameClassName = "",
    acronymClassName = "text-sky-600",
    fallback = "Therapist",
}) {
    const name = (fullName || "").trim() || fallback;
    const acronym = getTherapistTitleAcronym(licenseType);

    if (!acronym) {
        return <span className={className || undefined}>{name}</span>;
    }

    // Avoid double-appending if the stored name already includes the suffix
    const suffix = `, ${acronym}`;
    if (name.endsWith(suffix) || name.endsWith(` ${acronym}`)) {
        const bare = name.endsWith(suffix)
            ? name.slice(0, -suffix.length)
            : name.slice(0, -(acronym.length + 1));
        return (
            <span className={className || undefined}>
                <span className={nameClassName || undefined}>{bare}</span>
                <span className={acronymClassName}>, {acronym}</span>
            </span>
        );
    }

    return (
        <span className={className || undefined}>
            <span className={nameClassName || undefined}>{name}</span>
            <span className={acronymClassName}>, {acronym}</span>
        </span>
    );
}
