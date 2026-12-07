import type { ListingBooking, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { scheduledDepartures } from "@/lib/services/operators/listing-availability";
import { event, newGuestToken, normalisePhone, underDepartureLock } from "@/lib/services/rails/bookings";
import { markDepartureChanged } from "@/lib/services/rails/calendar-events";
import { newBookingReference } from "@/lib/services/rails/reference";

/**
 * A private charter Kai sold and took payment for on its own Stripe account.
 *
 * Kai holds the money and pays the operator out through its own ledger, so the
 * booking is written here as paid with nothing owed (`operatorNetCents: 0`): the
 * settlement cron must never pay the same charter a second time. What this does is
 * put the booking on the operator's dashboard and take the whole boat off the
 * calendar, with nobody having to do it by hand.
 *
 * Idempotent on the Kai inquiry id, so a retried webhook never books the boat twice.
 */
export type KaiCharterInput = {
  yachtSlug: string;
  /** The charter's start day, YYYY-MM-DD, in the operator's own time zone. */
  departsOn: string;
  guests: number;
  totalCents: number;
  currency: string;
  leadName: string;
  leadPhone?: string | null;
  leadEmail?: string | null;
  inquiryId: string;
  tripLabel?: string | null;
};

export type KaiCharterResult =
  | { ok: true; booking: ListingBooking; duplicate: boolean; conflict: boolean }
  | { ok: false; code: "INVALID" | "NO_OPERATOR" | "NO_SCHEDULE"; reason: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function createKaiCharterBooking(input: KaiCharterInput): Promise<KaiCharterResult> {
  const leadName = input.leadName?.trim();
  if (!input.inquiryId || !DAY.test(input.departsOn) || Number.isNaN(Date.parse(input.departsOn))) {
    return { ok: false, code: "INVALID", reason: "A charter needs an inquiry id and a start day as YYYY-MM-DD." };
  }
  if (!leadName || leadName.length < 2) return { ok: false, code: "INVALID", reason: "A charter needs the lead guest's name." };
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > 500) return { ok: false, code: "INVALID", reason: "Guests must be a whole number." };
  if (!Number.isInteger(input.totalCents) || input.totalCents < 0 || input.totalCents > 100_000_000) return { ok: false, code: "INVALID", reason: "That total does not look right." };

  // select, not include: only the columns every database has, so this works before the newest migrations land.
  const operator = await prisma.operatorProfile.findFirst({
    where: { claimedYachtSlugs: { has: input.yachtSlug } },
    select: { id: true },
  });
  if (!operator) return { ok: false, code: "NO_OPERATOR", reason: `No operator account is linked to ${input.yachtSlug}.` };

  const listing = await prisma.operatorListing.findFirst({
    where: { operatorProfileId: operator.id, channel: "NATIVE", schedules: { some: { active: true } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, currency: true, schedules: { where: { active: true } } },
  });
  if (!listing) return { ok: false, code: "NO_SCHEDULE", reason: `${input.yachtSlug} has no trip with a schedule yet.` };

  const departure = scheduledDepartures(listing.schedules, input.departsOn)[0];
  if (!departure) return { ok: false, code: "NO_SCHEDULE", reason: `${input.yachtSlug} does not sail on ${input.departsOn}.` };

  const marker = `Kai inquiry ${input.inquiryId}`;
  const result = await underDepartureLock(listing.id, departure.departsAt, async (tx) => {
    const existing = await tx.listingBooking.findFirst({ where: { listingId: listing.id, notes: { startsWith: marker } } });
    if (existing) return { booking: existing, duplicate: true, conflict: false };

    const now = new Date();
    const taken = await tx.listingSeatHold.aggregate({
      where: { listingId: listing.id, departsAt: departure.departsAt, OR: [{ confirmed: true }, { expiresAt: { gt: now } }] },
      _sum: { seats: true },
    });
    const conflict = (taken._sum.seats ?? 0) > 0;

    const phone = normalisePhone(input.leadPhone?.trim() || null);
    const booking = await tx.listingBooking.create({
      data: {
        reference: await uniqueReference(tx),
        listingId: listing.id,
        operatorProfileId: operator.id,
        scheduleId: departure.schedule.id,
        departsAt: departure.departsAt,
        timezone: departure.schedule.timezone,
        guests: input.guests,
        lines: [{ rateId: "kai-charter", label: input.tripLabel?.trim() || "Private charter", amountCents: input.totalCents, quantity: 1, perGuest: false }] as unknown as Prisma.InputJsonValue,
        totalCents: input.totalCents,
        currency: input.currency.toUpperCase(),
        status: "CONFIRMED",
        source: "KAI",
        paymentStatus: "PAID",
        paidAt: now,
        conservationCents: 0,
        operatorNetCents: 0,
        leadName,
        leadEmail: input.leadEmail?.trim().toLowerCase() || null,
        leadPhone: phone,
        notes: `${marker}. Paid through BluePass.`,
        guestToken: newGuestToken(),
      },
    });
    // The whole boat: a private charter takes every seat, so nobody can book the same day online.
    await tx.listingSeatHold.create({
      data: { listingId: listing.id, departsAt: departure.departsAt, seats: departure.schedule.capacityPerDeparture, confirmed: true, bookingId: booking.id },
    });
    await event(tx, booking.id, "created", "kai", conflict ? "Paid through BluePass. This day already had a booking: check it." : "Paid through BluePass");
    return { booking, duplicate: false, conflict };
  });

  if (!result.duplicate) await markDepartureChanged(operator.id, listing.id, departure.departsAt);
  return { ok: true, ...result };
}

async function uniqueReference(tx: Prisma.TransactionClient) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = newBookingReference();
    if (!(await tx.listingBooking.findUnique({ where: { reference }, select: { id: true } }))) return reference;
  }
  throw new Error("Could not allocate a booking reference.");
}
