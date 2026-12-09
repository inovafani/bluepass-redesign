"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP, reduced } from "@/lib/gsap";
import Button from "@/components/ui/Button";

const PROFILE = "https://www.instagram.com/bluepasslive/";

/* Hand-picked from @bluepasslive (the three pinned reels plus Kudanil Explorer). Covers are saved
   in public/instagram/ because Instagram refuses most logged-out fetches, so a live pull would
   break without warning. shortcut: a fixed list, swap the entries here when new posts should lead. */
const POSTS = [
  { code: "DcFxzrVjmKi", title: "Swimming with giants", place: "Freediving" },
  { code: "DcSmQz9FFuf", title: "Chasing the perfect line", place: "Surf" },
  { code: "DbhpE5DD0WQ", title: "A humpback, this close", place: "Whale season" },
  { code: "Dgr9Gpho2kd", title: "Kudanil Explorer", place: "Komodo, Indonesia" },
];

function IgGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function InstagramHighlights() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (reduced()) return;
      const trigger = { trigger: ref.current, start: "top 80%", once: true };
      gsap.from(".igh__head > *", { opacity: 0, y: 24, duration: 0.8, stagger: 0.08, ease: "bp-out", scrollTrigger: trigger });
      gsap.from(".igh__post", { opacity: 0, y: 48, duration: 1, stagger: 0.1, ease: "bp-out", scrollTrigger: trigger });
      gsap.from(".igh__cta", { opacity: 0, y: 16, duration: 0.8, delay: 0.5, ease: "bp-out", scrollTrigger: trigger });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="igh" aria-labelledby="igh-title">
      <div className="igh__head">
        <a href={PROFILE} target="_blank" rel="noopener noreferrer" className="igh__handle ds-micro">
          <IgGlyph size={14} />
          @bluepasslive
        </a>
        <h2 id="igh-title" className="ds-display-md igh__title">Out on the water, right now.</h2>
        <p className="ds-body-sm igh__body">
          Trips aren&rsquo;t bookable yet, but the ocean isn&rsquo;t waiting. Here&rsquo;s what we&rsquo;ve been
          watching, filming and sharing while we get ready.
        </p>
      </div>

      <ul className="igh__grid">
        {POSTS.map((p) => (
          <li key={p.code} className="igh__post">
            <a
              href={`https://www.instagram.com/reel/${p.code}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="igh__card"
              aria-label={`${p.title}, watch on Instagram`}
            >
              <Image
                src={`/instagram/${p.code}.jpg`}
                alt=""
                fill
                sizes="(max-width: 780px) 50vw, 260px"
                className="igh__img"
              />
              <span className="igh__scrim" aria-hidden />
              <span className="igh__badge" aria-hidden>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="igh__meta">
                <span className="ds-micro igh__place">{p.place}</span>
                <span className="ds-body-sm igh__name">{p.title}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="igh__cta">
        <Button variant="secondary" large href={PROFILE} target="_blank">
          <span className="igh__cta-label">
            <IgGlyph />
            See our Instagram page
          </span>
        </Button>
      </div>
    </section>
  );
}
