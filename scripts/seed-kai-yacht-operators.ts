/**
 * Gives every yacht in Kai's catalog an operator account, a profile, one private-charter trip
 * and a daily schedule, so a charter Kai sells has somewhere to land on a dashboard.
 *
 *   npx tsx --env-file=.env scripts/seed-kai-yacht-operators.ts            # dry run, writes nothing
 *   npx tsx --env-file=.env scripts/seed-kai-yacht-operators.ts --apply    # writes
 *
 * Plain SQL on purpose: it runs against a database that has not had the newest migrations,
 * where the generated Prisma client would ask for columns that are not there yet.
 * Safe to run twice: a yacht whose account already exists is skipped.
 *
 * Demo data. Every profile's WhatsApp number is DEMO_OPERATOR_PHONE (default: the test
 * operator number), the trip stays a DRAFT so nothing appears to travellers, and the one
 * password for all accounts is generated per run and printed once. Emails end in
 * .invalid, so nothing can ever be sent to them.
 */
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/services/auth/password";

// Same ids as Kai's src/core/bluepass/catalog.ts. Komodo is WITA, Raja Ampat is WIT.
const YACHTS: Array<{ slug: string; name: string; region: "Komodo" | "Raja Ampat"; maxGuests: number }> = [
  { slug: "alila-purnama", name: "Alila Purnama", region: "Komodo", maxGuests: 10 },
  { slug: "alexa", name: "Alexa", region: "Komodo", maxGuests: 2 },
  { slug: "calico-jack", name: "Calico Jack", region: "Komodo", maxGuests: 10 },
  { slug: "anne-bonny", name: "Anne Bonny", region: "Komodo", maxGuests: 8 },
  { slug: "celestia", name: "Celestia", region: "Komodo", maxGuests: 14 },
  { slug: "dunia-baru", name: "Dunia Baru", region: "Komodo", maxGuests: 14 },
  { slug: "jakare", name: "Jakare", region: "Komodo", maxGuests: 14 },
  { slug: "katharina", name: "Katharina", region: "Komodo", maxGuests: 12 },
  { slug: "mischief", name: "Mischief", region: "Komodo", maxGuests: 6 },
  { slug: "mutiara-laut", name: "Mutiara Laut", region: "Komodo", maxGuests: 10 },
  { slug: "aliikai", name: "Aliikai", region: "Raja Ampat", maxGuests: 15 },
  { slug: "carpe-diem", name: "Carpe Diem", region: "Raja Ampat", maxGuests: 12 },
  { slug: "fenides", name: "Fenides", region: "Raja Ampat", maxGuests: 11 },
  { slug: "majik", name: "Majik", region: "Raja Ampat", maxGuests: 8 },
  { slug: "amandira", name: "Amandira", region: "Raja Ampat", maxGuests: 10 },
];

const PHONE = process.env.DEMO_OPERATOR_PHONE?.trim() || "+6285337210180";
const apply = process.argv.includes("--apply");
const id = () => `c${randomBytes(12).toString("hex")}`;

async function main() {
  console.log(`${apply ? "APPLYING to" : "Dry run against"} ${new URL(process.env.DATABASE_URL ?? "postgres://unset").hostname}`);
  const password = randomBytes(9).toString("base64url");
  const passwordHash = hashPassword(password);
  let created = 0;

  for (const yacht of YACHTS) {
    const email = `${yacht.slug}@operators.bluepass.invalid`;
    const existing = await prisma.$queryRaw<Array<{ id: string }>>`SELECT id FROM "BluePassAccount" WHERE email = ${email}`;
    if (existing.length) { console.log(`skip   ${yacht.slug} (account exists)`); continue; }
    console.log(`${apply ? "create" : "would create"} ${yacht.slug}  ${yacht.region}  ${yacht.maxGuests} guests  ${email}`);
    if (!apply) continue;

    const accountId = id(), profileId = id(), listingId = id(), scheduleId = id();
    const zone = yacht.region === "Komodo" ? "Asia/Makassar" : "Asia/Jayapura";
    await prisma.$transaction([
      prisma.$executeRaw`INSERT INTO "BluePassAccount" (id, email, "emailVerifiedAt", "passwordHash", "displayName", roles, "updatedAt")
        VALUES (${accountId}, ${email}, now(), ${passwordHash}, ${yacht.name}, ARRAY['OPERATOR']::"BluePassAccountRole"[], now())`,
      prisma.$executeRaw`INSERT INTO "OperatorProfile" (id, "accountId", status, "companyName", "whatsappE164", "claimedYachtSlugs", country, "updatedAt")
        VALUES (${profileId}, ${accountId}, 'APPROVED'::"ApplicationStatus", ${yacht.name}, ${PHONE}, ARRAY[${yacht.slug}]::text[], 'ID', now())`,
      prisma.$executeRaw`INSERT INTO "OperatorListing" (id, "operatorProfileId", title, slug, category, region, description, "maxGuests", currency, channel, status, "updatedAt")
        VALUES (${listingId}, ${profileId}, ${`${yacht.name} private charter`}, ${`${yacht.slug}-private-charter`}, 'Private charter', ${yacht.region},
          ${`Private charter of ${yacht.name} in ${yacht.region}, booked through BluePass.`}, ${yacht.maxGuests}, 'USD', 'NATIVE'::"PmsPlatform", 'DRAFT'::"OperatorListingStatus", now())`,
      prisma.$executeRaw`INSERT INTO "ListingSchedule" (id, "listingId", label, weekdays, "departureTimes", "capacityPerDeparture", "minGuests", "cutoffHours", "maxAdvanceDays", timezone, active, "updatedAt")
        VALUES (${scheduleId}, ${listingId}, 'Charter start', ARRAY[]::int[], ARRAY['09:00']::text[], ${yacht.maxGuests}, 1, 0, 730, ${zone}, true, now())`,
    ]);
    created += 1;
  }

  if (apply && created) console.log(`\nCreated ${created}. One password for all of them (shown once): ${password}`);
  if (!apply) console.log("\nNothing written. Add --apply to create them.");
}

main().finally(() => prisma.$disconnect());
