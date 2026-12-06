import Link from "next/link";
import { categoryIcon, FALLBACK_TRIP_IMAGE, tripMoney } from "@/lib/discover";
import type { PublicOperator } from "@/lib/services/operators/public-operator";

/**
 * The public page of an operator on Bluepass, at the scale of the rest of the site: the same 1360px
 * wrap as Discover, the trip sheet's title size and hairline facts, and the Discover trip card itself
 * (the same `.trip` markup and styles) for each of their trips, opening the same sheet.
 *
 * It has to read well with no photo, which is where most operators start: the opening then carries
 * depth contours instead of an empty frame, and each card keeps its dark frame and type.
 */

const ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const SHIELD = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const PIN = (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11z" />
    <circle cx="12" cy="10" r="1.6" />
  </svg>
);

function cssImage(url: string) {
  return `url("${url.replace(/"/g, "%22")}")`;
}

function siteName(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
}

export default function OperatorProfileView({ operator }: { operator: PublicOperator }) {
  const { trips } = operator;
  const where = operator.regions.join(" · ");
  const lowest = trips.length ? trips.reduce((min, t) => (t.price < min.price ? t : min), trips[0]) : null;
  const bookable = trips.some((t) => t.bookUrl);

  return (
    <main className="opx">
      <header className={operator.heroImage ? "opx-hero" : "opx-hero opx-hero--plain"}>
        {operator.heroImage ? <div className="opx-hero__photo" style={{ backgroundImage: cssImage(operator.heroImage) }} /> : null}
        <div className="opx-hero__shade" />
        <div className="opx-wrap opx-hero__inner">
          <div className="opx-hero__copy">
            {operator.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="opx-logo" src={operator.logoUrl} alt={`${operator.name} logo`} />
            ) : null}
            {where ? (
              <span className="trip__loc ds-micro">
                {PIN} {where}
              </span>
            ) : null}
            <h1 className="ds-display-lg opx-title">{operator.name}</h1>
          </div>

          {lowest ? (
            <div className="opx-buy">
              <span className="trip__price">
                <span className="ds-micro">From</span>
                <span className="ds-display-md">{tripMoney(lowest.price, lowest.currency)}</span>
                <span className="ds-micro">/guest</span>
              </span>
              <a href="#trips" className="opx-pill opx-pill--solid">
                {bookable ? "Choose a trip" : "See their trips"} {ARROW}
              </a>
            </div>
          ) : null}
        </div>
      </header>

      <div className="opx-wrap">
        <dl className="opx-facts">
          <div className="opx-fact">
            <dt className="ds-micro">{trips.length === 1 ? "Trip" : "Trips"}</dt>
            <dd className="ds-body-sm">{trips.length}</dd>
          </div>
          {operator.categories.length ? (
            <div className="opx-fact">
              <dt className="ds-micro">They run</dt>
              <dd className="ds-body-sm">{operator.categories.join(", ")}</dd>
            </div>
          ) : null}
          <div className="opx-fact">
            <dt className="ds-micro">Prices</dt>
            <dd className="ds-body-sm">Their own, never a markup</dd>
          </div>
          <div className="opx-fact">
            <dt className="ds-micro">On Bluepass</dt>
            <dd className="ds-body-sm opx-vetted">{SHIELD} Vetted operator</dd>
          </div>
          {operator.website ? (
            <div className="opx-fact">
              <dt className="ds-micro">Their own site</dt>
              <dd className="ds-body-sm">
                <a href={operator.website} className="opx-site" target="_blank" rel="nofollow noopener noreferrer">
                  {siteName(operator.website)} {ARROW}
                </a>
              </dd>
            </div>
          ) : null}
        </dl>

        {operator.about ? <p className="ds-body-lg opx-about">{operator.about}</p> : null}

        <section id="trips" className="opx-trips" aria-labelledby="opx-trips-h">
          <h2 id="opx-trips-h" className="ds-display-md opx-h2">
            {trips.length === 1 ? "Their trip" : "Their trips"}
          </h2>
          {trips.length ? (
            <div className={trips.length <= 2 ? "opx-grid opx-grid--few" : "opx-grid"}>
              {trips.map((t) => {
                const photo = t.img && t.img !== FALLBACK_TRIP_IMAGE ? t.img : null;
                return (
                  <Link key={t.slug} href={`/?trip=${encodeURIComponent(t.slug)}`} className="trip" aria-labelledby={`opx-trip-${t.slug}`}>
                    <div className="trip__frame">
                      <span className="trip__img" style={photo ? { backgroundImage: cssImage(photo), backgroundSize: "cover", backgroundPosition: "center" } : undefined} />
                      <span className="trip__shade" />
                      <span className="trip__chips">
                        <span className="chip">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                            <path d={categoryIcon[t.category]} />
                          </svg>
                          {t.category}
                        </span>
                        {t.bookUrl ? <span className="chip opx-chip--go">Book now</span> : null}
                      </span>
                      <div className="trip__title">
                        <span className="trip__loc ds-micro">
                          {PIN} {t.region}
                        </span>
                        <h3 id={`opx-trip-${t.slug}`} className="ds-display-md trip__name">{t.name}</h3>
                      </div>
                    </div>
                    <div className="trip__body">
                      <div className="ds-body-sm trip__meta">
                        {t.duration} <span className="trip__dot">·</span> {t.detail}
                      </div>
                      <div className="trip__foot">
                        <div className="trip__price">
                          <span className="ds-display-md">{tripMoney(t.price, t.currency)}</span>
                          <span className="ds-micro">/guest</span>
                        </div>
                        <span className="opx-pill">View trip</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="ds-body-lg opx-muted">{operator.name} has no trips on Bluepass yet.</p>
          )}
        </section>

        {operator.gallery.length ? (
          <section className="opx-gallery" aria-labelledby="opx-gallery-h">
            <h2 id="opx-gallery-h" className="ds-display-md opx-h2">Gallery</h2>
            <ul className="opx-gallery__grid">
              {operator.gallery.map((url, index) => (
                <li key={url} className="opx-gallery__item">
                  {/* A plain <img>: our own file, already shrunk on upload. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`${operator.name}, photo ${index + 1} of ${operator.gallery.length}`} loading="lazy" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="opx-reef" aria-label="Conservation">
          <p className="ds-display-lg opx-reef__num" aria-hidden="true">5%</p>
          <div className="opx-reef__copy">
            <h2 className="ds-headline">A fixed 5% of every fare goes to the reef.</h2>
            <p className="ds-body">
              On every {operator.name} trip it is built into the price you see, not added to it. The operator sets that price, and Bluepass never marks it up.
            </p>
            <Link href="/conservation" className="opx-reef__link">Where it goes {ARROW}</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
