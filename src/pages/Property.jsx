import { propertyMapUrl, publicArea } from "../lib/maps.js";
import { Link, useLocation } from "react-router-dom";
import { ContactForm } from "../components/ContactForm.jsx";
import { Gallery } from "../components/Gallery.jsx";
import { AreaMap } from "../components/AreaMap.jsx";
import { site } from "../data/site.js";
import { routes } from "../data/routes.js";
import {
  formatNumber,
  formatPrice,
  propertyFacts,
  propertyStatus,
} from "../lib/listings.js";
import { propertySection, normalizePath } from "../lib/routing.js";
import { usePhone } from "../lib/phone.js";
import { PhoneContact } from "../components/PhoneContact.jsx";
import { PhoneTour } from "../components/PhoneTour.jsx";
import { SaveProperty } from "../components/PhoneFavorites.jsx";

export function Property({ property, lang }) {
  const phone = usePhone();
  const data = property.locales[lang];
  const features = (data.features || []).filter((feature) => feature.trim());
  const el = lang === "el";
  const { mapArea } = property;
  const area = publicArea(mapArea);
  const mapUrl =
    mapArea === undefined ? propertyMapUrl(property.mapUrl, lang) : null;
  const location =
    data.location?.trim() === data.address?.trim() ? "" : data.location;
  const section = propertySection(property, lang);
  const { state } = useLocation();
  const previous = state?.listingReturn;
  const backPath =
    typeof previous === "string" &&
    normalizePath(previous.split("?")[0]) === section.path
      ? previous
      : section.path;
  const photos = property.photos.map((photo) => ({
    src: photo.src,
    alt: photo.alt[lang],
  }));
  return (
    <div className="lpd-wrap">
      <nav
        className="lpd-breadcrumb"
        aria-label={el ? "Διαδρομή πλοήγησης" : "Breadcrumb"}
      >
        <Link to={routes.home[lang]}>{el ? "Αρχική" : "Home"}</Link> /{" "}
        <Link to={section.path}>{section.label}</Link> / {data.title}
      </nav>
      <Link className="lpd-back" to={backPath} state={phone && state?.resultsKey ? {resultsKey: state.resultsKey} : undefined}>
        {el ? "← Πίσω στα Ακίνητα" : "← Back to Properties"}
      </Link>
      {phone && <SaveProperty property={property} lang={lang} />}
      <div className="lpd-layout">
        <div className="lpd-left-col">
          <div className="lpd-photo-col">
            <Gallery photos={photos} lang={lang} title={data.title} />
            {phone && <PhoneTour key={property.id} property={property} lang={lang} />}
          </div>
          <div className="lpd-side-col lpd-side-col--under-photos">
            <div className="lpd-agent-card">
              <div className="lpd-agent-photo" aria-hidden="true">
                LEAF
              </div>
              <h3>{site.name}</h3>
              <p className="lpd-agent-role">
                {el ? "Σύμβουλος Ακινήτων" : "Real Estate Consultant"}
              </p>
              <a className="lpd-btn" href={site.phoneHref}>
                {site.phone}
              </a>
              <a
                className="lpd-btn lpd-btn-outline"
                href={`mailto:${site.email}?subject=${encodeURIComponent(`Property ${property.reference || property.id}`)}`}
              >
                ✉ {el ? "Αποστολή Email" : "Send Email"}
              </a>
              <hr />
              <ContactForm
                lang={lang}
                kind="appointment"
                propertyId={property.reference || property.id}
                propertyTitle={data.title}
              />
            </div>
          </div>
        </div>
        <div className="lpd-content-col">
          <div className="lpd-header">
            <div className="lpd-header-main">
              <span className="lpd-badge">
                {propertyStatus(property, lang)}
              </span>
              <p className="lpd-reference">
                {el ? "Κωδικός ακινήτου" : "Property reference"}:{" "}
                {property.reference || property.id}
              </p>
              <h1>{data.title}</h1>
              {data.address && <p className="lpd-address">{data.address}</p>}
            </div>
            <div className="lpd-header-price">
              <div className="lpd-price">
                {formatPrice(property.price, lang)}
                {property.transaction === "rent" && (
                  <small>{el ? " / μήνα" : " / month"}</small>
                )}
              </div>
              <div className="lpd-price-per">
                ≈ {formatNumber(property.price / property.sqm, lang)} €/
                {el ? "τ.μ." : "m²"}
              </div>
            </div>
          </div>
          <div className="lpd-body">
            <div className="lpd-main-col">
              <div className="lpd-facts">
                {propertyFacts(property, lang).map((fact) => (
                  <div className="lpd-fact" key={fact.key}>
                    <strong>{fact.value}</strong>
                    <small>{fact.label}</small>
                  </div>
                ))}
              </div>
              <h2>{el ? "Περιγραφή" : "Description"}</h2>
              <p className="lpd-description">{data.description}</p>
              {features.length > 0 && (
                <>
                  <h2>
                    {el ? "Χαρακτηριστικά & Παροχές" : "Features & Amenities"}
                  </h2>
                  <ul className="lpd-features">
                    {features.map((feature, index) => (
                      <li key={index}>{feature.replace(/^✔\s*/, "")}</li>
                    ))}
                  </ul>
                </>
              )}
              {(area || location || mapUrl) && (
                <>
                  <h2>{el ? "Τοποθεσία" : "Location"}</h2>
                  {area && data.address && (
                    <p className="lpd-area-name">{data.address}</p>
                  )}
                  {location && <p>{location}</p>}
                  {area && (
                    <>
                      <AreaMap area={area} lang={lang} />
                      <p className="lpd-area-note">
                        {el
                          ? "Ο κύκλος δείχνει την ευρύτερη περιοχή του ακινήτου. Η ακριβής διεύθυνση δεν εμφανίζεται."
                          : "The circle shows the general area of the property. The exact address is not shown."}
                      </p>
                    </>
                  )}
                  {mapUrl && (
                    <>
                      <iframe
                        className="lpd-map-frame"
                        title={`${el ? "Χάρτης" : "Map"} - ${data.title}`}
                        src={mapUrl}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                      {data.mapNote && (
                        <p className="lpd-map-note">{data.mapNote}</p>
                      )}
                    </>
                  )}
                </>
              )}
              <p className="lpd-disclaimer">
                {el
                  ? "Καταβάλλουμε κάθε προσπάθεια για την ακρίβεια και την ενημέρωση των αγγελιών μας. Οι πληροφορίες παρέχονται με επιφύλαξη τυχόν ανακριβειών, παραλείψεων ή μεταβολών."
                  : "We make every effort to keep our listings accurate and up to date. Information is provided subject to possible inaccuracies, omissions or changes."}
              </p>
            </div>
          </div>
        </div>
      </div>
      {phone && <PhoneContact property={property} lang={lang} />}
    </div>
  );
}
