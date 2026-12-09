import type { Metadata } from "next";
import DiscoverPageContent from "@/components/discover/DiscoverPageContent";
import WaitlistGate from "@/components/discover/WaitlistGate";
import InstagramHighlights from "@/components/discover/InstagramHighlights";
import SiteFooter from "@/components/SiteFooter";

/* Evaluated server-side, before any trip data is fetched - a plain (non-NEXT_PUBLIC) env var read
   in a Server Component decides whether the real Discover query even runs. Tony, 2026-08-27: trip
   listings should be genuinely unreachable while Bluepass is still onboarding its first operators,
   not just visually covered by something dismissible - so this gates the fetch itself, not just
   what's rendered on top of it. Flip off in Vercel once ready to launch properly. */
const waitlistGateEnabled = process.env.WAITLIST_POPUP_ENABLED === "true";

export const revalidate = 300;

/* Copy supplied by Tony, 2026-11-10 (with his January 2027 launch target). It promises no listing,
   price or availability, because none is live yet. Reused for OpenGraph and Twitter. */
const TITLE = "Bluepass | Surf, sail and dive trips, booked direct";
const DESCRIPTION =
  "Bluepass is a marine booking marketplace for surf, sail and dive trips in Australia and Indonesia. Launching January 2027. Join the early list.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  // Explicit: the root is prerendered at the internal path "/index", so the layout's relative "./" resolves to /index here.
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/**
 * Trips, served at the root (nav label "Trips" as of 2026-08-21 - was "Discover"; this
 * page/component and its files still go by "Discover" internally, only the visible label changed).
 *
 * It lives here rather than at /discover so the landing page is just
 * bluepass.co — the URL carries no path. /discover is kept as a redirect to this page so older
 * links survive.
 */
export default async function DiscoverPage() {
  if (waitlistGateEnabled) {
    return (
      // No opaque background here (unlike the real Discover <main> below): WaitlistGate's own
      // backdrop is `position: fixed`, so an opaque background on this box would paint over it
      // everywhere main's own box reaches - which, since main isn't offset, is the full page
      // including behind the transparent Nav. SiteFooter carries its own solid background, so
      // leaving main transparent doesn't affect how the footer reads once scrolled to.
      <main style={{ position: "relative" }}>
        <WaitlistGate />
        <InstagramHighlights />
        <SiteFooter />
      </main>
    );
  }

  return <DiscoverPageContent />;
}
