import { prisma } from "@/lib/db/prisma";
import { FALLBACK_TRIP_IMAGE, type Trip } from "@/lib/discover";
import { fetchSyncedTrips } from "@/lib/services/discover/operator-listings-as-trips";
import { ensureOperatorSlug } from "@/lib/services/operators/operator-slug";

/**
 * What a traveller sees about an operator who is on Bluepass, for the operators who have no prepared
 * page of their own: the ones who registered, were approved, and have trips. Only what the operator
 * or Bluepass has actually recorded appears here; a field that is empty stays empty.
 */
export type PublicOperator = {
  slug: string;
  name: string;
  about: string | null;
  logoUrl: string | null;
  website: string | null;
  /** Places their trips run, in the order the trips come. */
  regions: string[];
  /** Kinds of trip they run (Dive, Sail & Yacht, ...), without repeats. */
  categories: string[];
  /** The photo at the top: their chosen cover, else the first gallery photo, else a photo from one of their trips. */
  heroImage: string | null;
  /** Photos they added themselves, shown below their trips. */
  gallery: string[];
  trips: Trip[];
};

/** The operators whose page travellers can open: approved or live, never a page still waiting for review. */
const PUBLIC_STATUSES = ["APPROVED", "LIVE"] as const;

export async function loadPublicOperator(slug: string): Promise<PublicOperator | null> {
  const profile = await prisma.operatorProfile.findFirst({
    where: { slug, status: { in: [...PUBLIC_STATUSES] } },
    select: { id: true, slug: true, companyName: true, about: true, logoUrl: true, coverUrl: true, galleryUrls: true, websiteUrl: true },
  });
  if (!profile) return null;

  const trips = await fetchSyncedTrips({ operatorProfileId: profile.id });
  // A trip's own photo, never the stand-in the grid uses when a trip has none.
  const tripPhoto = trips.map((t) => (t.img && t.img !== FALLBACK_TRIP_IMAGE ? t.img : t.gallery?.[0] ?? null)).find(Boolean) ?? null;

  return {
    slug: await ensureOperatorSlug(profile),
    name: profile.companyName ?? "Operator",
    about: profile.about?.trim() || null,
    logoUrl: profile.logoUrl,
    website: profile.websiteUrl ? (/^https?:\/\//.test(profile.websiteUrl) ? profile.websiteUrl : `https://${profile.websiteUrl}`) : null,
    regions: [...new Set(trips.map((t) => t.region).filter(Boolean))],
    categories: [...new Set(trips.map((t) => t.category))],
    heroImage: profile.coverUrl ?? profile.galleryUrls[0] ?? tripPhoto,
    gallery: profile.galleryUrls,
    trips,
  };
}
