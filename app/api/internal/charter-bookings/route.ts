import { NextRequest, NextResponse } from "next/server";
import { createKaiCharterBooking } from "@/lib/services/rails/kai-charter";

export const runtime = "nodejs";

/** Kai calls this once a charter is paid, so the booking lands on the operator's dashboard and blocks the day. */
export async function POST(request: NextRequest) {
  if (!isAuthorizedKaiBridgeRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });

  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const result = await createKaiCharterBooking({
    yachtSlug: text(body.yachtSlug),
    departsOn: text(body.departsOn),
    guests: Number(body.guests),
    totalCents: Number(body.totalCents),
    currency: text(body.currency) || "USD",
    leadName: text(body.leadName),
    leadPhone: text(body.leadPhone) || null,
    leadEmail: text(body.leadEmail) || null,
    inquiryId: text(body.inquiryId),
    tripLabel: text(body.tripLabel) || null,
  });

  if (!result.ok) return NextResponse.json({ error: result.reason, code: result.code }, { status: result.code === "INVALID" ? 400 : 422 });
  return NextResponse.json({ ok: true, reference: result.booking.reference, duplicate: result.duplicate, conflict: result.conflict });
}

/** Same convention as /api/internal/operator-payout-account: Kai sends its BLUEPASS_APP_SERVICE_TOKEN, which is this app's INTERNAL_SERVICE_TOKEN. */
function isAuthorizedKaiBridgeRequest(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const expected = process.env.INTERNAL_SERVICE_TOKEN?.trim();
  return Boolean(token && expected && token === expected);
}
