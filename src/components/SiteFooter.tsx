import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { getConferenceByYear } from "@/lib/queries/conferences";
import { getSelectedYear } from "@/lib/year";

async function FooterData() {
  const year = await getSelectedYear();
  const conference = await getConferenceByYear(year);
  return (
    <Footer
      year={year}
      footerDescription={conference?.footer_description ?? null}
    />
  );
}

function FooterSkeleton() {
  return <footer className="bg-dark border-t border-white/10 py-14" />;
}

export default function SiteFooter() {
  return (
    <Suspense fallback={<FooterSkeleton />}>
      <FooterData />
    </Suspense>
  );
}
