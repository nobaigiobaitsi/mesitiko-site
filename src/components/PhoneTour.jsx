import { useState } from "react";
import { phoneTour } from "../lib/phoneTour.js";
import { PhoneSheet } from "./PhoneSheet.jsx";

export function PhoneTour({ property, lang }) {
  const [open, setOpen] = useState(false);
  const src = phoneTour(property);
  if (!src) return null;
  const el = lang === "el";
  const label = el ? "Περιήγηση 360°" : "360° tour";
  return (
    <>
      <button
        type="button"
        className="lp-tour"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M8 16c-4-.7-6-2-6-4 0-5.7 20-5.7 20 0 0 2.2-3.6 4-9 4m3-3-3 3 3 3" />
        </svg>
        {label}
      </button>
      {open && (
        <PhoneSheet title={label} lang={lang} onDismiss={() => setOpen(false)}>
          <iframe
            className="lp-tour-frame"
            title={label + " · " + property.locales[lang].title}
            src={src}
            allowFullScreen
            referrerPolicy="no-referrer"
          />
          <a
            className="lp-tour"
            href={src}
            target="_blank"
            rel="noopener noreferrer"
          >
            {el ? "Άνοιγμα σε νέα καρτέλα" : "Open in a new tab"} ↗
          </a>
        </PhoneSheet>
      )}
    </>
  );
}
