import { getTherapistTitleAcronym } from "@/lib/constants";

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
 */
export function TherapistDisplayName({
    fullName,
    licenseType,
    fallback = "Therapist",
    className = "",
    acronymClassName = "text-blue-600",
}) {
    const name = (fullName || "").trim() || fallback;
    const acronym = getTherapistTitleAcronym(licenseType);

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
