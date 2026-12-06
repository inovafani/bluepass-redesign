"use client";

import { useState, useTransition } from "react";
import ImagePicker from "@/components/admin/blog/ImagePicker";
import ActionNotice from "@/components/rails/ActionNotice";
import Button from "@/components/ui/Button";
import TripGallery from "@/components/operator/TripGallery";
import type { RailsActionState } from "@/app/operator/rails-actions";
import { savePageAboutAction, savePageCoverAction, savePageGalleryAction, savePageLogoAction } from "@/app/operator/your-page/profile-actions";

const IDLE: RailsActionState = { status: "idle" };
const ENDPOINT = "/api/operator/listing-image";
const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const ABOUT_MAX = 800;

/** One photo, saved the moment it is uploaded or removed. */
function SinglePhoto({ label, hint, aspect, initialUrl, save }: { label: string; hint: string; aspect: string; initialUrl: string | null; save: (url: string | null) => Promise<RailsActionState> }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [state, setState] = useState<RailsActionState>(IDLE);
  const [pending, startTransition] = useTransition();

  const change = (next: string) => {
    setUrl(next);
    setState(IDLE);
    startTransition(async () => setState(await save(next || null)));
  };

  return (
    <div className="rl-stack rl-photo" aria-busy={pending}>
      <ImagePicker
        label={label}
        hint={pending ? "Saving…" : hint}
        value={url}
        onChange={change}
        endpoint={ENDPOINT}
        accept={ACCEPT}
        spec="Any size: shrunk to HD, under 500 KB · JPG, PNG, WebP or AVIF"
        aspect={aspect}
        allowUrl={false}
        compress
      />
      <ActionNotice state={state} />
    </div>
  );
}

/**
 * What an operator says about themselves on their public page: a few lines above their trips, a logo, a
 * cover photo, and a gallery below their trips. Photos save as soon as they are added; the text saves on
 * its button. It all shows on the page straight away.
 */
export default function PublicPageEditor({ about, logoUrl, coverUrl, galleryUrls }: { about: string; logoUrl: string | null; coverUrl: string | null; galleryUrls: string[] }) {
  const [text, setText] = useState(about);
  const [state, setState] = useState<RailsActionState>(IDLE);
  const [pending, startTransition] = useTransition();
  const left = ABOUT_MAX - text.length;

  return (
    <>
      <section className="adm-block">
        <header className="adm-block__head">
          <h2 className="ds-headline adm-block__title">About your business</h2>
          <p className="ds-caption adm-block__note">A few lines above your trips. Say who you are, where you run, and what a guest can expect. Leave it blank to say nothing.</p>
        </header>
        <div className="adm-card">
          <form
            className="rl-stack"
            onSubmit={(event) => {
              event.preventDefault();
              setState(IDLE);
              startTransition(async () => setState(await savePageAboutAction(text)));
            }}
          >
            <label className="rl-field">
              <span className="ds-micro rl-field__label">Description</span>
              <textarea
                name="about"
                rows={6}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Family-run since 2009, we take small groups out to the outer reef from Cairns…"
                className="rl-input rl-input--area"
                aria-describedby="about-count"
              />
              <span id="about-count" className="ds-micro rl-muted">
                {left >= 0 ? `${left} characters left` : `${-left} characters over`}
              </span>
            </label>
            <div>
              <Button type="submit" variant="primary" magnetic={false} disabled={pending || left < 0}>
                {pending ? "Saving…" : "Save description"}
              </Button>
            </div>
            <ActionNotice state={state} />
          </form>
        </div>
      </section>

      <section className="adm-block">
        <header className="adm-block__head">
          <h2 className="ds-headline adm-block__title">Logo and cover</h2>
          <p className="ds-caption adm-block__note">The logo sits on your page header. The cover is the photo behind your name. Without a cover we use your first gallery photo, then a photo from one of your trips.</p>
        </header>
        <div className="adm-card">
          <div className="rl-stack">
            <SinglePhoto label="Logo" hint="Square works best." aspect="1 / 1" initialUrl={logoUrl} save={savePageLogoAction} />
            <SinglePhoto label="Cover photo" hint="Wide and bright works best." aspect="16 / 9" initialUrl={coverUrl} save={savePageCoverAction} />
          </div>
        </div>
      </section>

      <section className="adm-block">
        <header className="adm-block__head">
          <h2 className="ds-headline adm-block__title">Gallery</h2>
          <p className="ds-caption adm-block__note">Shown below your trips. Add up to 12 photos and put them in the order you want with the arrows. The first one is shown first.</p>
        </header>
        <div className="adm-card">
          <TripGallery initialUrls={galleryUrls} save={savePageGalleryAction} />
        </div>
      </section>
    </>
  );
}
