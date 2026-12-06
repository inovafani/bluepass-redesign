import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

/** "Dummy Marine Tours (test)" becomes "dummy-marine-tours-test". Never empty. */
export function slugifyOperatorName(name: string | null | undefined) {
  const slug = (name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return slug || "operator";
}

/**
 * The address of an operator's public page, made on the spot for a profile that has none yet.
 * The migration gave every profile that existed then its slug; anything created since gets one
 * here, the first time a page or a trip needs to link to it. A name already taken becomes -2, -3...
 */
export async function ensureOperatorSlug(profile: { id: string; slug: string | null; companyName: string | null }) {
  if (profile.slug) return profile.slug;
  const base = slugifyOperatorName(profile.companyName);
  for (let n = 1; n <= 50; n += 1) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    try {
      const set = await prisma.operatorProfile.updateMany({ where: { id: profile.id, slug: null }, data: { slug: candidate } });
      if (set.count === 1) return candidate;
      // Someone else gave this profile a slug first: use theirs.
      const row = await prisma.operatorProfile.findUnique({ where: { id: profile.id }, select: { slug: true } });
      if (row?.slug) return row.slug;
    } catch (error) {
      // The slug is taken by another operator: try the next one.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
    }
  }
  throw new Error("Could not find a free address for this operator's page.");
}
