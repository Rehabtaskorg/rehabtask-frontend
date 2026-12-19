import Link from "next/link";
import { MdPeople, MdMedicalServices, MdArrowForward } from "react-icons/md";
import Header from "@/components/shared/Header";
import Footer from "@/components/shared/Footer";

const ROLES = [
    {
        href: "/register/customer",
        icon: MdPeople,
        title: "I'm an Agency or Patient",
        description: "Post cases and book therapists for home visits.",
    },
    {
        href: "/register/therapist",
        icon: MdMedicalServices,
        title: "I'm a Therapist",
        description: "Get booked for home-health visits.",
    },
];

export default function JoinPage() {
    return (
        <div className="flex min-h-screen flex-col bg-background-light">
            <Header />
            <main className="flex flex-1 flex-col items-center justify-center p-6 md:p-16">
                <div className="w-full max-w-3xl text-center">
                    <h1 className="text-3xl font-bold text-text-main mb-2">Join RehabTask</h1>
                    <p className="text-text-muted mb-10">Choose your role to get started.</p>

                    <div className="grid gap-6 md:grid-cols-2">
                        {ROLES.map(({ href, icon: Icon, title, description }) => (
                            <Link
                                key={href}
                                href={href}
                                className="group flex flex-col items-start rounded-2xl border border-border-light bg-card-light p-8 text-left shadow-sm transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <Icon className="text-2xl" />
                                </span>
                                <h2 className="text-xl font-semibold text-text-main mb-2">{title}</h2>
                                <p className="text-sm text-text-muted mb-6">{description}</p>
                                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                                    Continue <MdArrowForward className="text-sm" />
                                </span>
                            </Link>
                        ))}
                    </div>

                    <p className="mt-10 text-sm text-text-muted">
                        Already have an account?{" "}
                        <Link href="/login" className="font-semibold text-primary hover:underline">
                            Log in
                        </Link>
                    </p>
                </div>
            </main>
            <Footer />
        </div>
    );
}
