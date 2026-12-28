import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import BackgroundGlow from "@/components/BackgroundGlow";
import CommitteeClient from "@/components/CommitteeClient";
import { getCommitteeGroups } from "@/lib/queries/committee";
import { getConferences } from "@/lib/queries/conferences";
import { getSelectedYear } from "@/lib/year";

export const metadata: Metadata = {
  title: "Committee — TGen AI 2027",
  description:
    "Organizing committee and technical committees for the International Conference on Generative AI 2027.",
};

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

async function YearBadge() {
  const year = await getSelectedYear();
  return (
    <div className="inline-flex flex-wrap justify-center items-center gap-2 glass px-4 py-2 rounded-full mb-6 sm:mb-8 text-xs sm:text-sm font-medium text-primary-200 border border-primary-500/30">
      <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
      <span>TGen AI {year} Organizing Boards</span>
    </div>
  );
}

async function CommitteeData() {
  const year = await getSelectedYear();
  const groups = await getCommitteeGroups(year);
  return <CommitteeClient groups={groups} />;
}

function NavbarSkeleton() {
  return <div className="fixed w-full z-50 glass py-4 h-[72px]" />;
}

function CommitteeSkeleton() {
  return (
    <main className="relative z-10 py-10 sm:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="glass p-5 sm:p-8 rounded-3xl h-64 animate-pulse"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

function YearBadgeSkeleton() {
  return (
    <div className="inline-block h-8 w-56 glass rounded-full animate-pulse mb-6 sm:mb-8" />
  );
}

export default function CommitteePage() {
  return (
    <>
      <BackgroundGlow />
      <Suspense fallback={<NavbarSkeleton />}>
        <NavbarData />
      </Suspense>

      <header className="relative min-h-[50vh] sm:min-h-[60vh] flex items-center justify-center pt-24 sm:pt-28 pb-10">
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
          <Suspense fallback={<YearBadgeSkeleton />}>
            <YearBadge />
          </Suspense>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-4 sm:mb-6 leading-tight">
            Our <span className="text-gradient">Committee</span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-300 max-w-3xl mx-auto mb-6 sm:mb-10 font-light">
            Meet the global network of researchers, chairs, and technical experts
            leading our program and steering the future of Generative AI in
            healthcare.
          </p>
        </div>
      </header>

      <Suspense fallback={<CommitteeSkeleton />}>
        <CommitteeData />
      </Suspense>

      <SiteFooter />
    </>
  );
}
