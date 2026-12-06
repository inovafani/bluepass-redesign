import Link from "next/link";

/**
 * The operator, as a card of its own on a trip: logo (or their initial), name, the "vetted" mark, how
 * many trips they run, and a button to their page. A name set in the middle of a line of text does not
 * look like somewhere you can go; this does. Used on the trip sheet and on the booking page, so it only
 * takes tokens and plain markup and reads on both the dark and the light theme.
 */
export default function OperatorCard({
  name,
  slug,
  logoUrl,
  tripCount,
  region,
}: {
  name: string;
  slug: string;
  logoUrl?: string | null;
  tripCount?: number;
  region?: string | null;
}) {
  const facts = [tripCount ? `${tripCount} ${tripCount === 1 ? "trip" : "trips"}` : null, region].filter(Boolean).join(" · ");

  return (
    <Link href={`/operators/${slug}`} className="ocard" aria-label={`${name}: view their profile and all their trips`}>
      <span className="ocard__avatar" aria-hidden="true">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" />
        ) : (
          <span>{name.trim().charAt(0).toUpperCase() || "B"}</span>
        )}
      </span>
      <span className="ocard__who">
        <span className="ocard__name">{name}</span>
        <span className="ocard__vetted ds-micro">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          Vetted operator
        </span>
        {facts ? <span className="ocard__facts ds-body-sm">{facts}</span> : null}
      </span>
      <span className="ocard__go">View profile</span>
    </Link>
  );
}
