import { MdVerified } from "react-icons/md";

export function TherapistVerifiedBadge({ onAvatar = false }) {
    return (
        <span
            className={onAvatar
                ? "absolute bottom-0 right-0 inline-flex items-center rounded-full border-2 border-white bg-emerald-600 p-1 text-xs text-white"
                : "inline-flex shrink-0 items-center text-blue-600"}
            title="HIPAA attestation completed"
        >
            <MdVerified className="size-[1.1em]" aria-hidden="true" />
            <span className="sr-only">Verified</span>
        </span>
    );
}
