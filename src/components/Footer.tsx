import Link from "next/link";
import Logo from "./Logo";
import { getSelectedYear } from "@/lib/year";
import { getConferenceByYear } from "@/lib/queries/conferences";

export async function Footer() {
  const year = await getSelectedYear();
  const conf = await getConferenceByYear(year).catch(() => null);

  const footerText =
    conf?.footer_description ||
    `International Conference on Trends in Generative AI ${year} — Generative AI for Healthcare. Bringing together researchers, clinicians, and engineers for real-world clinical impact.`;

  return (
    <footer className="relative border-t border-white/10 bg-dark/60 pt-14 pb-8 mt-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Logo />
              <span className="font-display text-2xl font-extrabold text-gradient">
                TGenAI {year}
              </span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              {footerText}
            </p>
          </div>

          {/* Conference links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-primary-400 mb-4">
              Conference
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/#about" className="hover:text-white transition">About Conference</Link></li>
              <li><Link href="/#tracks" className="hover:text-white transition">Tracks &amp; Scopes</Link></li>
              <li><Link href="/#speakers" className="hover:text-white transition">Keynote Speakers</Link></li>
              <li><Link href="/#authors" className="hover:text-white transition">For Authors</Link></li>
            </ul>
          </div>

          {/* Participants */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-primary-400 mb-4">
              For Participants
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/#registration" className="hover:text-white transition">Registration Fees</Link></li>
              <li><Link href="/#venue" className="hover:text-white transition">Venue &amp; Map</Link></li>
              <li><Link href="/#accommodations" className="hover:text-white transition">Accommodation</Link></li>
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-primary-400 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/committee" className="hover:text-white transition">Committee</Link></li>
              <li><Link href="/contact-us" className="hover:text-white transition">Contact Us</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms-of-service" className="hover:text-white transition">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            © {year} International Conference on Generative AI. All rights reserved. Peer review managed via Microsoft CMT.
          </p>
          <div className="flex items-center gap-5 text-xs text-gray-500">
            <Link href="/privacy-policy" className="hover:text-gray-300 transition">Privacy Policy</Link>
            <Link href="/terms-of-service" className="hover:text-gray-300 transition">Terms of Service</Link>
            <Link href="/committee" className="hover:text-gray-300 transition">Committee</Link>
            <Link href="/contact-us" className="hover:text-gray-300 transition">Contact Us</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
