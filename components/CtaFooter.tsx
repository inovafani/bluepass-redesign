"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, reduced } from "@/lib/gsap";
import { ctaImage } from "@/lib/data";
import ParallaxMedia from "./ui/ParallaxMedia";
import { MaskLines, Rail } from "./ui/Text";
import Button from "./ui/Button";
import SiteFooter from "./SiteFooter";
import WaitlistDialog from "./discover/WaitlistDialog";

const SCRIM = 0.6;

/** `tripsLocked` (WAITLIST_POPUP_ENABLED, read by the page) turns both CTAs into the coming-soon popup. */
export default function CtaFooter({ tripsLocked = false }: { tripsLocked?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [soonOpen, setSoonOpen] = useState(false);
  const soon = () => setSoonOpen(true);

  useGSAP(
    () => {
      if (reduced()) return;
      gsap
        .timeline({ scrollTrigger: { trigger: ".cta", start: "top 65%", once: true } })
        .from(".cta__ctas > *", { opacity: 0, y: 26, duration: 1, stagger: 0.1 }, 0.5)
        .from(".cta__note", { opacity: 0, duration: 0.9 }, 0.8);
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="section section--gap">
      <div
        className="cta"
        style={{
          position: "relative",
          minHeight: 600,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <ParallaxMedia src={ctaImage} alt="" strength={20} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, rgba(10,10,9,${(SCRIM * 0.4).toFixed(
              2,
            )}) 0%, rgba(10,10,9,${SCRIM}) 100%)`,
          }}
        />

        <div
          className="shell"
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 22,
            paddingTop: "clamp(64px,7vw,96px)",
            paddingBottom: "clamp(64px,7vw,96px)",
          }}
        >
          <MaskLines lines={["Book the ocean.", "Leave it better."]} className="ds-display-lg" stagger={0.13} />
          <div className="cta__ctas" style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <Button variant="primary" large onClick={tripsLocked ? soon : () => window.location.assign("/")}>
              Explore trips
            </Button>
            <Button
              variant="translucent"
              large
              onClick={tripsLocked ? soon : () => window.dispatchEvent(new Event("kai:open"))}
            >
              Ask Kai →
            </Button>
          </div>
          <span className="cta__note ds-micro" style={{ color: "rgba(255,255,255,0.55)" }}>
            or continue on WhatsApp
          </span>
        </div>

        <Rail label="Book" />
      </div>

      <WaitlistDialog open={soonOpen} onClose={() => setSoonOpen(false)} />

      <SiteFooter />
    </section>
  );
}
