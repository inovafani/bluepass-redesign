"use server";

import { currentOperatorAccess } from "@/lib/services/operator/guard";
import { savePublicPage, type PagePatch } from "@/lib/services/operator/public-page";
import type { RailsActionState } from "@/app/operator/rails-actions";

/**
 * The operator's own public page: what they say about themselves, their logo, cover photo and gallery.
 * The profile is found from the signed-in account, never from anything the form sends.
 */
async function save(patch: PagePatch): Promise<RailsActionState> {
  const access = await currentOperatorAccess();
  if (!access.ok) return { status: "error", message: "Your session has expired. Sign in again and retry. Nothing was changed." };
  const result = await savePublicPage(access.profile.id, patch);
  return result.ok ? { status: "done", message: result.message } : { status: "error", message: result.message, field: result.field };
}

export async function savePageAboutAction(about: string): Promise<RailsActionState> {
  return save({ about });
}

export async function savePageLogoAction(url: string | null): Promise<RailsActionState> {
  return save({ logoUrl: url });
}

export async function savePageCoverAction(url: string | null): Promise<RailsActionState> {
  return save({ coverUrl: url });
}

export async function savePageGalleryAction(urls: string[]): Promise<RailsActionState> {
  return save({ galleryUrls: urls });
}
