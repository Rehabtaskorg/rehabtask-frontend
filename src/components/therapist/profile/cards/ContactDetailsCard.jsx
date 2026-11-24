"use client";

import { MdContactPhone, MdLock, MdEdit } from "react-icons/md";
import Button from "@/components/ui/Button";
import { formatShortDate } from "@/utils/dates";
import { InfoRow } from "./InfoRow";

const US_STATE_SEPARATOR = ", ";

function addressLineLooksComplete(line1, city, state) {
    if (!line1 || !city) return false;
    const lower = line1.toLowerCase();
    return lower.includes(city.toLowerCase()) || (state && lower.includes(state.toLowerCase()));
}

function formatAddress(profile) {
    const line1 = profile?.addressLine1?.trim();
    const line2 = profile?.addressLine2?.trim();
    const city = profile?.city?.trim();
    const state = profile?.state?.trim();
    const zip = profile?.zipCode?.trim();

    if (line1 && addressLineLooksComplete(line1, city, state)) {
        return [line1, line2].filter(Boolean).join(US_STATE_SEPARATOR) || null;
    }

    const street = [line1, line2].filter(Boolean).join(US_STATE_SEPARATOR);
    const region = [city, state].filter(Boolean).join(US_STATE_SEPARATOR);
    const tail = [region, zip].filter(Boolean).join(" ");

    return [street, tail].filter(Boolean).join(US_STATE_SEPARATOR) || null;
}

export function ContactDetailsCard({ profile, isOnboardingComplete, onEdit }) {
    const address = formatAddress(profile);
    const emergencyContact = [profile?.emergencyContactName, profile?.emergencyContactPhone]
        .filter(Boolean)
        .join(" · ");

    return (
        <div className="rounded-xl border border-border-light bg-card-light p-6 shadow-sm">
            <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                        <MdContactPhone className="text-xl text-primary" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-text-main">Contact &amp; Address</h3>
                        <p className="text-sm text-text-muted">
                            Where you live and who we call in an emergency.
                        </p>
                    </div>
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onEdit}
                    disabled={!isOnboardingComplete}
                >
                    <MdEdit className="text-base" />
                    Edit
                </Button>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                <InfoRow label="Home Address" value={address} />
                <InfoRow label="Emergency Contact" value={emergencyContact || null} />
                <InfoRow
                    label="Date of Birth"
                    value={profile?.dateOfBirth ? formatShortDate(profile.dateOfBirth) : null}
                    icon={<MdLock className="text-sm" />}
                />
            </div>

            <div className="mt-2 border-t border-border-light pt-2">
                <InfoRow
                    label="Home Visits"
                    value={profile?.doesHomeVisits ? "Available for home visits" : "Not offering home visits"}
                    icon={<MdLock className="text-sm" />}
                />
                <p className="pl-7 text-xs text-text-muted">
                    Offering home visits requires auto insurance on file, so this is managed
                    in your insurance documents.
                </p>
            </div>
        </div>
    );
}
