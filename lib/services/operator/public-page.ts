import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { ensureOperatorSlug } from "@/lib/services/operators/operator-slug";
import { isListingImageUrl } from "@/lib/services/storage/listing-images";

/**
 * What an operator says about themselves on their public page (/operators/<slug>): a few lines of
 * text above their trips, a logo, a cover photo, and a gallery below their trips. Everything saves at
 * once and shows straight away. The operator is already approved, so there is no review step; Bluepass
 * can hide a page if one is ever a problem.
 */

export const ABOUT_MAX = 800;
export const GALLERY_MAX = 12;

export type PagePatch = Partial<{
  about: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  galleryUrls: string[];
}>;

export type SavePageResult = { ok: true; message: string } | { ok: false; message: string; field?: string };

/** Pure: the text as it will be stored, or what is wrong with it. Blank means "say nothing". */
export function cleanAbout(raw: string): { ok: true; value: string | null } | { ok: false; message: string } {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (text.length > ABOUT_MAX) return { ok: false, message: `Keep it to ${ABOUT_MAX} characters. It is ${text.length} now.` };
  return { ok: true, value: text || null };
}

/** Pure: the gallery as it will be stored (no repeats, our own uploads only, at most 12), or what is wrong. */
export function cleanGallery(urls: string[]): { ok: true; value: string[] } | { ok: false; message: string } {
  const unique = [...new Set(urls)];
  if (unique.length > GALLERY_MAX) return { ok: false, message: `You can have up to ${GALLERY_MAX} photos here.` };
  if (!unique.every(isListingImageUrl)) return { ok: false, message: "One of those photos was not uploaded here. Choose the file again." };
  return { ok: true, value: unique };
}

/** Saves some of the page's fields for this operator and makes the public page show them. */
export async function savePublicPage(profileId: string, patch: PagePatch): Promise<SavePageResult> {
  const data: PagePatch = {};

  if (patch.about !== undefined) {
    const about = cleanAbout(patch.about ?? "");
    if (!about.ok) return { ok: false, message: about.message, field: "about" };
    data.about = about.value;
  }
  for (const key of ["logoUrl", "coverUrl"] as const) {
    const value = patch[key];
    if (value === undefined) continue;
    if (value && !isListingImageUrl(value)) return { ok: false, message: "That photo was not uploaded here. Choose the file again." };
    data[key] = value || null;
  }
  if (patch.galleryUrls !== undefined) {
    const gallery = cleanGallery(patch.galleryUrls);
    if (!gallery.ok) return { ok: false, message: gallery.message, field: "gallery" };
    data.galleryUrls = gallery.value;
  }

  const profile = await prisma.operatorProfile.update({ where: { id: profileId }, data, select: { id: true, slug: true, companyName: true } });
  const slug = await ensureOperatorSlug(profile);
  revalidatePath(`/operators/${slug}`);
  revalidatePath("/operator/your-page");
  return { ok: true, message: "Saved. It is on your page now." };
}
