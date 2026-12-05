import { getTherapistTitleAcronym } from "@/lib/constants";

const COMPACT_NAME_LIMIT = 16;

/**
 * Therapist name with a colored service-type abbreviation beside it.
 * Renders e.g. "Sarah Chen, PT" where PT is medium blue so it reads apart from the name.
 *
 * @param {Object} props
 * @param {string|null|undefined} props.fullName
 * @param {string|null|undefined} props.licenseType - primaryLicenseType / licenseType
 * @param {string} [props.fallback="Therapist"] - Shown when fullName is empty
 * @param {string} [props.className] - Classes on the outer wrapper
 * @param {string} [props.acronymClassName="text-blue-600"] - Classes on the abbreviation
 * @param {boolean} [props.compact=false] - Shortens the name and reserves room for the abbreviation
 */
export function TherapistDisplayName({
    fullName,
    licenseType,
    fallback = "Therapist",
    className = "",
    acronymClassName = "text-blue-600",
    compact = false,
}) {
    const name = (fullName || "").trim() || fallback;
    const acronym = getTherapistTitleAcronym(licenseType);

    if (compact) {
        const characters = Array.from(name);
        const displayName = characters.length > COMPACT_NAME_LIMIT
            ? `${characters.slice(0, COMPACT_NAME_LIMIT - 1).join("").trimEnd()}…`
            : name;

        return (
            <span
                className={`inline-flex max-w-full min-w-0 align-bottom ${className}`}
                title={acronym ? `${name}, ${acronym}` : name}
            >
                <span className="min-w-0 truncate">{displayName}</span>
                {acronym && (
                    <span className="shrink-0 whitespace-nowrap">
                        {", "}
                        <span className={`font-bold ${acronymClassName}`}>{acronym}</span>
                    </span>
                )}
            </span>
        );
    }

    if (!acronym) {
        return <span className={className || undefined}>{name}</span>;
    }

    return (
        <span className={className || undefined}>
            {name},{" "}
            <span className={`font-bold ${acronymClassName}`}>{acronym}</span>
        </span>
    );
}
