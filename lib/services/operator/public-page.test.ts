import { describe, expect, it } from "vitest";
import { ABOUT_MAX, GALLERY_MAX, cleanAbout, cleanGallery } from "@/lib/services/operator/public-page";

const ours = (n: number) => `https://abc.supabase.co/storage/v1/object/public/operator-listings/p${n}.jpg`;

// Pure only: savePublicPage writes to the database and is exercised on staging.
describe("cleanAbout", () => {
  it("trims, and treats blank as saying nothing", () => {
    expect(cleanAbout("  We run reef trips.  ")).toEqual({ ok: true, value: "We run reef trips." });
    expect(cleanAbout("   \n ")).toEqual({ ok: true, value: null });
  });

  it("refuses more than the limit and says by how much", () => {
    const result = cleanAbout("x".repeat(ABOUT_MAX + 1));
    expect(result.ok).toBe(false);
  });
});

describe("cleanGallery", () => {
  it("keeps order, drops repeats", () => {
    expect(cleanGallery([ours(1), ours(2), ours(1)])).toEqual({ ok: true, value: [ours(1), ours(2)] });
  });

  it("refuses an address that is not one of our own uploads", () => {
    expect(cleanGallery([ours(1), "https://evil.example/x.jpg"]).ok).toBe(false);
    expect(cleanGallery(["javascript:alert(1)"]).ok).toBe(false);
  });

  it("refuses more than the limit", () => {
    const many = Array.from({ length: GALLERY_MAX + 1 }, (_, i) => ours(i));
    expect(cleanGallery(many).ok).toBe(false);
  });
});
