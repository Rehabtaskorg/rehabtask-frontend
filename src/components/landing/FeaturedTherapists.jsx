import Link from "next/link";
import FadeIn from "@/components/ui/FadeIn";
import UserAvatar from "@/components/ui/UserAvatar";
import { MdLocationOn, MdWorkHistory, MdVerified, MdStar, MdArrowForward } from "react-icons/md";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const FALLBACK_THERAPISTS = [
    { id: "f1", primaryLicenseType: "Physical Therapist", yearsOfExperience: 8 },
    { id: "f2", primaryLicenseType: "Occupational Therapist", yearsOfExperience: 6 },
    { id: "f3", primaryLicenseType: "Speech-Language Pathologist", yearsOfExperience: 7 },
    { id: "f4", primaryLicenseType: "Physical Therapist", yearsOfExperience: 10 },
];

const FEATURED_IMAGE = {
    src: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=600&h=800&fit=crop",
};

const experienceLabel = (years) =>
    years != null ? `${years} ${years === 1 ? "year" : "years"} experience` : null;

const locationLabel = (t) => {
    const area = t.workAreas?.[0];
    if (!area?.city && !area?.state) return null;
    return [area.city, area.state].filter(Boolean).join(", ");
};

const rateLabel = (t) =>
    t.ratePerVisit != null ? `$${parseFloat(t.ratePerVisit)}` : null;

async function fetchFeatured() {
    try {
        const res = await fetch(`${API_URL}/therapists/search?sortBy=rating&limit=6`, { next: { revalidate: 300 } });
        if (!res.ok) return null;
        const json = await res.json();
        return json.data?.therapists || null;
    } catch {
        return null;
    }
}

export default async function FeaturedTherapists() {
    const data = await fetchFeatured();
    const therapists = data?.length > 0 ? data : FALLBACK_THERAPISTS;
    const cards = therapists.slice(0, 4);
    const featured = therapists[4] || null;
    const bottom = therapists[5] || null;

    return (
        <section className="py-20 bg-muted-light">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <FadeIn className="text-center max-w-2xl mx-auto mb-12 flex flex-col items-center gap-2">
                    <h2 className="text-3xl md:text-4xl font-bold text-primary text-balance">Available Therapists, right now</h2>
                    <p className="text-text-muted">Browse verified professionals ready to take cases</p>
                    <Link
                        href="/therapists"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all"
                    >
                        View all therapists <MdArrowForward className="text-sm" />
                    </Link>
                </FadeIn>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Left: 2x2 therapist cards */}
                    <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {cards.map((t, i) => (
                            <FadeIn
                                key={t.id}
                                delay={i * 0.1}
                                duration={0.4}
                                className="h-full flex flex-col justify-between rounded-2xl border border-border-light bg-card-light p-6 shadow-sm hover:shadow-md transition-shadow"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3 mb-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <UserAvatar name={t.fullName || `Licensed ${t.primaryLicenseType}`} photoUrl={t.profilePhotoUrl} size="lg" />
                                            <div className="min-w-0">
                                                <h3 className="text-base font-bold text-text-main leading-snug truncate">
                                                    {t.fullName || `Licensed ${t.primaryLicenseType}`}
                                                </h3>
                                                <p className="text-sm text-text-muted truncate">{t.primaryLicenseType}</p>
                                            </div>
                                        </div>
                                        {t.licenseVerified && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-muted-light px-2.5 py-1 text-xs font-medium text-primary shrink-0">
                                                <MdVerified className="text-sm" /> Verified
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 mb-6">
                                        {locationLabel(t) && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-muted-light px-2.5 py-1 text-sm text-text-muted">
                                                <MdLocationOn className="text-sm" /> {locationLabel(t)}
                                            </span>
                                        )}
                                        {experienceLabel(t.yearsOfExperience) && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-muted-light px-2.5 py-1 text-sm text-text-muted tabular-nums">
                                                <MdWorkHistory className="text-sm" /> {experienceLabel(t.yearsOfExperience)}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-border-light flex items-center justify-between gap-2">
                                    {rateLabel(t) ? (
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-lg font-bold text-text-main tabular-nums">{rateLabel(t)}</span>
                                            <span className="text-sm text-text-muted">/ visit</span>
                                        </div>
                                    ) : <span />}
                                    <Link
                                        href={`/therapists/${t.id}`}
                                        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all"
                                    >
                                        View profile <MdArrowForward className="text-sm" />
                                    </Link>
                                </div>
                            </FadeIn>
                        ))}
                    </div>

                    {/* Right: featured spotlight */}
                    <aside className="lg:col-span-4 flex">
                        <FadeIn
                            delay={0.3}
                            className="relative w-full min-h-96 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between p-6"
                        >
                            <div
                                className="absolute inset-0 bg-cover bg-center"
                                style={{ backgroundImage: `url(${featured?.profilePhotoUrl || FEATURED_IMAGE.src})` }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/60 to-primary/20" />

                            <div className="relative z-10 flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                                    <MdStar className="text-sm" /> Featured Therapist
                                </span>
                            </div>

                            <div className="relative z-10 flex flex-col gap-4 mt-auto pt-8">
                                {featured ? (
                                    <div>
                                        <p className="text-sm text-white/80 mb-1">{featured.primaryLicenseType}</p>
                                        <h3 className="text-2xl font-bold text-white mb-2">
                                            {featured.fullName || `Licensed ${featured.primaryLicenseType}`}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-2 mb-3">
                                            {experienceLabel(featured.yearsOfExperience) && (
                                                <span className="rounded bg-white/15 px-2.5 py-1 text-sm text-white tabular-nums">
                                                    {experienceLabel(featured.yearsOfExperience)}
                                                </span>
                                            )}
                                            {rateLabel(featured) && (
                                                <span className="rounded bg-white/15 px-2.5 py-1 text-sm font-medium text-white tabular-nums">
                                                    {rateLabel(featured)} / visit
                                                </span>
                                            )}
                                        </div>
                                        <Link
                                            href={`/therapists/${featured.id}`}
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-white/80 transition-colors"
                                        >
                                            View profile <MdArrowForward className="text-sm" />
                                        </Link>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-sm text-white/80">Featured Therapist</p>
                                        <h3 className="text-2xl font-bold text-white mt-1">Verified professionals, ready now</h3>
                                    </div>
                                )}

                                {bottom && (
                                    <Link
                                        href={`/therapists/${bottom.id}`}
                                        className="pt-4 border-t border-white/20 flex items-center justify-between gap-2 group"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-white truncate">
                                                {bottom.fullName || `Licensed ${bottom.primaryLicenseType}`}
                                            </p>
                                            <p className="text-sm text-white/70 tabular-nums truncate">
                                                {[bottom.fullName ? bottom.primaryLicenseType : null, experienceLabel(bottom.yearsOfExperience)].filter(Boolean).join(" · ")}
                                            </p>
                                        </div>
                                        <MdArrowForward className="text-lg text-white shrink-0 group-hover:translate-x-0.5 transition-transform" />
                                    </Link>
                                )}
                            </div>
                        </FadeIn>
                    </aside>
                </div>
            </div>
        </section>
    );
}
