import { Suspense } from "react";
import { Footer } from "@/components/Footer";

function FooterSkeleton() {
  return <footer className="bg-dark border-t border-white/10 py-14" />;
}

export default function SiteFooter() {
  return (
    <Suspense fallback={<FooterSkeleton />}>
      <Footer />
    </Suspense>
  );
}
