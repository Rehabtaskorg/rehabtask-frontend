import { MdStar } from "react-icons/md";

export function TherapistReviewsPill({ rating, reviewCount = 0 }) {
    return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border-light bg-white px-2.5 py-0.5 text-xs text-text-muted">
            <MdStar className="text-sm text-amber-500" aria-hidden="true" />
            <span className="font-bold text-text-main">{rating || "—"}</span>
            <span>({reviewCount} {reviewCount === 1 ? "review" : "reviews"})</span>
        </span>
    );
}
