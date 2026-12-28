import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import BackgroundGlow from "@/components/BackgroundGlow";
import { getConferences } from "@/lib/queries/conferences";
import { getPrivacyPolicy } from "@/lib/queries/legal";
import { getSelectedYear } from "@/lib/year";

export const metadata: Metadata = { title: "Privacy Policy — TGen AI 2027" };

async function NavbarData() {
  const [conferences, year] = await Promise.all([
    getConferences(),
    getSelectedYear(),
  ]);
  return (
    <Navbar
      years={conferences.map((c) => c.year)}
      currentYear={year}
    />
  );
}

async function PrivacyHero() {
  const year = await getSelectedYear();
  const policy = await getPrivacyPolicy(year);

  return (
    <>
      <div className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full mb-6 sm:mb-8 text-xs sm:text-sm font-medium text-primary-200 border border-primary-500/30">
        <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
        <span>
          Privacy Policy for TGen AI {year}
          {policy?.updated_year ? ` • Updated ${policy.updated_year}` : ""}
        </span>
      </div>
      <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-4 sm:mb-6 leading-tight text-white">
        Privacy Policy
      </h1>
      <p className="text-base sm:text-lg md:text-xl text-gray-300 max-w-2xl mx-auto font-light">
        {policy?.subtitle ??
          "How we collect, protect and use personal information for conference participants and visitors."}
      </p>
    </>
  );
}

async function PrivacyBody() {
  const year = await getSelectedYear();
  const policy = await getPrivacyPolicy(year);

  if (!policy) {
    return (
      <div className="glass p-8 rounded-2xl text-gray-300">
        <p>Privacy policy for {year} is not available yet.</p>
      </div>
    );
  }

  const sections = [
    { title: "Introduction", body: policy.intro },
    { title: "Information We Collect", body: policy.info_collect },
    { title: "How We Use Information", body: policy.how_we_use },
    { title: "Cookies & Tracking", body: policy.cookies_tracking },
  ].filter((s) => s.body);

  return (
    <div className="glass rounded-3xl p-6 sm:p-8 md:p-10 border border-white/10 space-y-6 sm:space-y-8">
      {sections.map((s) => (
        <div key={s.title}>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white mb-2 sm:mb-3">
            {s.title}
          </h2>
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
            {s.body}
          </p>
        </div>
      ))}

      <div>
        <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white mb-2 sm:mb-3">
          Contact
        </h2>
        <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
          Questions about this policy can be directed to{" "}
          <a
            href={`mailto:${policy.contact_email}`}
            className="text-secondary hover:underline"
          >
            {policy.contact_email}
          </a>
          .
        </p>
      </div>
    </div>
  );
}

function NavbarSkeleton() {
  return <div className="fixed w-full z-50 glass py-4 h-[72px]" />;
}

function HeroSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-72 glass rounded-full animate-pulse mx-auto" />
      <div className="h-14 w-96 glass rounded-2xl animate-pulse mx-auto" />
      <div className="h-6 w-80 glass rounded-xl animate-pulse mx-auto" />
    </div>
  );
}

function BodySkeleton() {
  return <div className="glass rounded-3xl p-10 h-96 animate-pulse" />;
}

export default function PrivacyPage() {
  return (
    <>
      <BackgroundGlow />
      <Suspense fallback={<NavbarSkeleton />}>
        <NavbarData />
      </Suspense>

      <header className="relative pt-28 sm:pt-32 pb-12 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/hero_bg.png"
            alt="Background"
            className="w-full h-full object-cover opacity-20 mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-dark/60 via-dark/80 to-dark" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10 text-center animate-fade-in-up">
          <Suspense fallback={<HeroSkeleton />}>
            <PrivacyHero />
          </Suspense>
        </div>
      </header>

      <main className="relative z-10 pb-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-12 max-w-4xl">
          <Suspense fallback={<BodySkeleton />}>
            <PrivacyBody />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
