import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import BackgroundGlow from "@/components/BackgroundGlow";
import { getConferences } from "@/lib/queries/conferences";
import { getTermsOfService } from "@/lib/queries/legal";
import { getSelectedYear } from "@/lib/year";

export const metadata: Metadata = { title: "Terms of Service — TGen AI" };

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

async function TermsContent() {
  const year = await getSelectedYear();
  const terms = await getTermsOfService(year);

  if (!terms) {
    return (
      <div className="glass p-8 rounded-2xl text-gray-300">
        <p>Terms of service for {year} are not available yet.</p>
      </div>
    );
  }

  return (
    <div className="glass p-8 rounded-2xl text-gray-300 space-y-4">
      {terms.content.split("\n\n").map((para, i) => (
        <p key={i}>{para}</p>
      ))}
      <p>
        For immediate questions, please contact{" "}
        <a
          href={`mailto:${terms.contact_email}`}
          className="text-secondary hover:underline"
        >
          {terms.contact_email}
        </a>
        .
      </p>
    </div>
  );
}

async function TermsTitle() {
  const year = await getSelectedYear();
  return (
    <h1 className="font-display text-5xl font-bold mb-8 text-gradient">
      Terms of Service
      <span className="ml-3 text-primary-300 text-2xl align-middle">{year}</span>
    </h1>
  );
}

function NavbarSkeleton() {
  return <div className="fixed w-full z-50 glass py-4 h-[72px]" />;
}

function ContentSkeleton() {
  return <div className="glass p-8 rounded-2xl h-48 animate-pulse" />;
}

export default function TermsPage() {
  return (
    <>
      <BackgroundGlow />
      <Suspense fallback={<NavbarSkeleton />}>
        <NavbarData />
      </Suspense>
      <main className="relative z-10 pt-32 pb-24">
        <div className="container mx-auto px-6 lg:px-12 max-w-4xl">
          <Suspense fallback={<div className="h-12 w-80 glass rounded-xl animate-pulse mb-8" />}>
            <TermsTitle />
          </Suspense>
          <Suspense fallback={<ContentSkeleton />}>
            <TermsContent />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
