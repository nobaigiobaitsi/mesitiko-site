import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { asset } from "../lib/assets.js";
import { isPhone } from "../lib/phone.js";

const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const paths = {
  prev: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  close: "M5 5l14 14M19 5 5 19",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  zoomIn: "M20.5 20.5 16 16M7 10.5h7m-3.5-3.5v7",
  zoomOut: "M20.5 20.5 16 16M7 10.5h7",
};

function Glyph({ name }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name.startsWith("zoom") && <circle cx="10.5" cy="10.5" r="7.5" />}
      <path d={paths[name]} />
    </svg>
  );
}

function centerThumbnail(strip, item, animate = false) {
  const left = item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2;
  const nearby = Math.abs(strip.scrollLeft - left) < strip.clientWidth;
  strip.scrollTo({
    left,
    behavior: animate && nearby && !reduceMotion() ? "smooth" : "instant",
  });
}

function Filmstrip({ photos, selected, pick, el }) {
  const rail = useRef(null);

  // The dialog has no layout until showModal(). Recenter then and on rotation.
  useLayoutEffect(() => {
    const strip = rail.current;
    const observer = new ResizeObserver(() => {
      if (strip.clientWidth)
        centerThumbnail(strip, strip.querySelector("[aria-current]"));
    });
    observer.observe(strip);
    return () => observer.disconnect();
  }, []);

  // The catalogue supplies full-size photos. Only fetch thumbnails as they
  // approach the visible part of this strip, even on very long galleries.
  useEffect(() => {
    const strip = rail.current;
    const items = strip.querySelectorAll("img[data-src]");
    const load = (img) => {
      img.src = img.dataset.src;
    };
    if (!window.IntersectionObserver) {
      items.forEach(load);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          load(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { root: strip, rootMargin: "0px 48px" },
    );
    items.forEach((img) => observer.observe(img));
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const strip = rail.current;
    const item = strip.children[selected];
    centerThumbnail(strip, item, true);
    if (strip.contains(document.activeElement))
      item.focus({ preventScroll: true });
  }, [selected]);

  return (
    <div
      className="lpd-film"
      ref={rail}
      role="group"
      aria-label={el ? "Μικρογραφίες" : "Thumbnails"}
    >
      {photos.map((photo, index) => (
        <button
          key={index}
          type="button"
          className="lpd-thumb"
          aria-label={`${el ? "Φωτογραφία" : "Photo"} ${index + 1}`}
          aria-current={index === selected ? "true" : undefined}
          tabIndex={index === selected ? 0 : -1}
          onClick={() => pick(index)}
        >
          <img
            alt=""
            data-src={asset(photo.src)}
            decoding="async"
            fetchPriority="low"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
          <span aria-hidden="true">{index + 1}</span>
        </button>
      ))}
    </div>
  );
}

// Animate the real photo between its cropped preview and its uncropped frame.
// Only uniform scaling is used, including for portraits on landscape screens.
function movePhoto(trigger, stage, closing) {
  if (reduceMotion() || !stage.animate) return;
  const from = trigger.getBoundingClientRect();
  const to = stage.getBoundingClientRect();
  const img = trigger.querySelector("img.active");
  if (!img?.naturalWidth || !to.width || !to.height) return;
  const fit = Math.min(
    to.width / img.naturalWidth,
    to.height / img.naturalHeight,
  );
  const cover = Math.max(
    from.width / img.naturalWidth,
    from.height / img.naturalHeight,
  );
  const scale = cover / fit;
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const x = Math.max(0, (to.width - from.width / scale) / 2);
  const y = Math.max(0, (to.height - from.height / scale) / 2);
  return stage.animate(
    [
      {
        transform: `translate(${dx}px,${dy}px) scale(${scale})`,
        clipPath: `inset(${y}px ${x}px round 12px)`,
      },
      {
        transform: "translate(0,0) scale(1)",
        clipPath: "inset(0px 0px round 0px)",
      },
    ],
    {
      duration: isPhone() ? (closing ? 170 : 260) : closing ? 270 : 460,
      direction: closing ? "reverse" : "normal",
      easing: closing
        ? "cubic-bezier(.5,0,.4,1)"
        : "cubic-bezier(.21,.72,.23,1)",
    },
  );
}

export function Gallery({ photos, lang, title }) {
  const el = lang === "el";
  const count = photos.length;
  const [{ index: selected, direction }, setSelection] = useState({
    index: 0,
    direction: 1,
  });
  const [frame, setFrame] = useState({ current: 0 });
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const stage = useRef(null);
  const gesture = useRef(null);
  const pan = useRef({ x: 0, y: 0 });
  const { current, previous, failed } = frame;
  const source = asset(photos[selected].src);
  const busy = current !== selected;

  // Keep the current frame visible until the next photo has decoded.
  // Ignore late responses if the visitor moved again.
  useEffect(() => {
    if (!busy) return;
    let cancelled = false;
    const img = new Image();
    const commit = (error) => {
      if (!cancelled)
        setFrame({
          current: selected,
          direction,
          previous: error || failed || reduceMotion() ? undefined : current,
          failed: error,
        });
    };
    img.onload = async () => {
      try {
        await img.decode();
      } catch {
        /* A loaded image may still be usable. */
      }
      commit(!img.naturalWidth);
    };
    img.onerror = () => commit(true);
    img.src = source;
    return () => {
      cancelled = true;
    };
  }, [busy, current, direction, failed, selected, source]);

  useLayoutEffect(() => {
    const surface = open ? stage.current : trigger.current;
    if (open) {
      const modal = dialog.current;
      modal.showModal();
      modal
        .querySelector(".leaf-lightbox-close")
        .focus({ preventScroll: true });
      movePhoto(trigger.current, surface, false);
    }
    // Keep a photo swipe from becoming a browser fling that swallows the
    // next tap. Preserve vertical page scrolling and multi-touch gestures.
    function keepDragLocal(event) {
      if (!event.cancelable || event.touches.length !== 1) return;
      if (!open) {
        const start = gesture.current;
        const point = event.touches[0];
        if (
          !start ||
          Math.abs(point.clientX - start.x) <= Math.abs(point.clientY - start.y)
        )
          return;
      }
      event.preventDefault();
    }
    surface.addEventListener("touchmove", keepDragLocal, { passive: false });
    return () => surface.removeEventListener("touchmove", keepDragLocal);
  }, [open]);

  function position(x = 0, y = 0) {
    const box = stage.current;
    const img = box?.querySelector("img.active");
    if (!img?.naturalWidth) return;
    const fit = Math.min(
      box.clientWidth / img.naturalWidth,
      box.clientHeight / img.naturalHeight,
    );
    const bound = (v, limit) =>
      Math.sign(v) * Math.min(Math.abs(v), Math.max(0, limit));
    pan.current = {
      x: bound(x, img.naturalWidth * fit - box.clientWidth / 2),
      y: bound(y, img.naturalHeight * fit - box.clientHeight / 2),
    };
    box.style.setProperty("--pan-x", pan.current.x + "px");
    box.style.setProperty("--pan-y", pan.current.y + "px");
  }
  useEffect(() => {
    if (!zoom) return;
    const reset = () => position();
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, [zoom]);

  function pick(index) {
    setZoom(false);
    // Keep the intended direction even when crossing the first/last photo.
    if (index !== selected && count > 1)
      setSelection({
        index: (index + count) % count,
        direction: index < selected ? -1 : 1,
      });
  }
  function toggleZoom(event) {
    if (failed || busy) return;
    const box = stage.current.getBoundingClientRect();
    if (event?.detail)
      position(
        box.left + box.width / 2 - event.clientX,
        box.top + box.height / 2 - event.clientY,
      );
    else position();
    setZoom(!zoom);
  }

  function dismiss() {
    const modal = dialog.current;
    if (modal.dataset.closing) return;
    modal.dataset.closing = "true";
    const finish = () => {
      delete modal.dataset.closing;
      modal.close();
    };
    setZoom(false);
    const animation = movePhoto(trigger.current, stage.current, true);
    if (animation) animation.finished.then(finish, finish);
    else finish();
  }

  function keys(event) {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    const targets = {
      ArrowLeft: selected - 1,
      ArrowRight: selected + 1,
      Home: 0,
      End: count - 1,
    };
    if (Object.hasOwn(targets, event.key)) {
      event.preventDefault();
      pick(targets[event.key]);
    }
  }

  const drag = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) {
        gesture.current = null;
        return;
      }
      gesture.current = {
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
        pan: pan.current,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event) {
      const start = gesture.current;
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x,
        dy = event.clientY - start.y;
      if (Math.hypot(dx, dy) > 8) start.moved = true;
      if (zoom && start.moved) {
        event.currentTarget.dataset.dragging = "true";
        position(start.pan.x + dx, start.pan.y + dy);
      }
    },
    onPointerUp(event) {
      delete event.currentTarget.dataset.dragging;
      const start = gesture.current;
      if (start?.id !== event.pointerId) return;
      start.id = null;
      const dx = event.clientX - start.x,
        dy = event.clientY - start.y;
      if (!zoom && Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.4)) {
        start.moved = true;
        pick(selected + (dx < 0 ? 1 : -1));
      }
    },
    onPointerCancel(event) {
      delete event.currentTarget.dataset.dragging;
      gesture.current = null;
    },
    onClick(event) {
      if (event.detail && gesture.current?.moved) return;
      if (open) toggleZoom(event);
      else setOpen(true);
    },
  };

  const picture = failed ? (
    <span className="lpd-photo-error">
      {el ? "Η φωτογραφία δεν είναι διαθέσιμη." : "Photo unavailable."}
    </span>
  ) : (
    <>
      {previous != null && (
        <img
          className="lpd-slide-img outgoing"
          key={previous}
          src={asset(photos[previous].src)}
          alt=""
          draggable="false"
        />
      )}
      <img
        className="lpd-slide-img active"
        key={current}
        src={asset(photos[current].src)}
        alt={photos[current].alt || title}
        draggable="false"
        decoding="async"
        onError={() => setFrame({ current, failed: true })}
        onAnimationEnd={(event) => {
          if (event.animationName === "lpd-settle" || event.animationName === "lp-settle")
            setFrame((old) => (old.current === current ? { current } : old));
        }}
      />
    </>
  );

  const label = el ? "Φωτογραφίες ακινήτου" : "Property photos";
  const zoomLabel = zoom
    ? el
      ? "Επαναφορά μεγέθους"
      : "Reset zoom"
    : el
      ? "Μεγέθυνση 2×"
      : "Zoom in 2×";
  const number = (n) => String(n).padStart(2, "0");
  const counter = (
    <span className="lpd-slide-counter" aria-live="polite" aria-atomic="true">
      {number(current + 1)} <span>/</span> {number(count)}
      <span className="leaf-visually-hidden">
        {failed
          ? el
            ? "Η φωτογραφία δεν είναι διαθέσιμη."
            : "Photo unavailable."
          : photos[current].alt || title}
      </span>
    </span>
  );
  const arrows = (full) =>
    count > 1 &&
    ["prev", "next"].map((direction, i) => (
      <button
        key={direction}
        type="button"
        className={`lpd-slide-arrow ${full ? "leaf-lightbox" : "lpd-slide"}-${direction}`}
        aria-label={
          i
            ? el
              ? "Επόμενη φωτογραφία"
              : "Next photo"
            : el
              ? "Προηγούμενη φωτογραφία"
              : "Previous photo"
        }
        onClick={() => pick(selected + (i ? 1 : -1))}
      >
        <Glyph name={direction} />
      </button>
    ));
  const strip = count > 1 && (
    <Filmstrip photos={photos} selected={selected} pick={pick} el={el} />
  );

  return (
    <>
      <div
        className="lpd-gallery"
        role="group"
        aria-label={label}
        onKeyDown={keys}
      >
        <div className="lpd-slider">
          <button
            type="button"
            className="lpd-gallery-open"
            style={{ "--slide-dir": frame.direction }}
            ref={trigger}
            aria-label={
              el
                ? "Προβολή φωτογραφιών σε πλήρη οθόνη"
                : "Open photos full screen"
            }
            aria-haspopup="dialog"
            aria-busy={busy}
            {...drag}
          >
            {picture}
            <span className="lpd-expand">
              <Glyph name="expand" />
              {el ? "Πλήρης οθόνη" : "Full screen"}
            </span>
          </button>
          {arrows(false)}
          {counter}
        </div>
        {strip}
      </div>
      <dialog
        ref={dialog}
        className="leaf-lightbox"
        aria-label={label}
        onKeyDown={keys}
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
        onClose={() => {
          setZoom(false);
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dismiss();
        }}
      >
        {open && (
          <>
            {!failed && (
              <img
                className="lpd-cinema-ambient"
                src={asset(photos[current].src)}
                alt=""
                key={current}
              />
            )}
            <div className="lpd-cinema-bar">
              <span className="lpd-cinema-brand">
                LEAF
                <span className="logo-leaf-icon" aria-hidden="true" />
              </span>
              <span className="lpd-cinema-title">{title}</span>
              {counter}
              <button
                type="button"
                className="leaf-lightbox-zoom"
                aria-label={zoomLabel}
                title={zoomLabel}
                aria-disabled={Boolean(failed || busy)}
                onClick={() => toggleZoom()}
              >
                <Glyph name={zoom ? "zoomOut" : "zoomIn"} />
              </button>
              <button
                type="button"
                className="leaf-lightbox-close"
                aria-label={el ? "Κλείσιμο φωτογραφιών" : "Close photos"}
                onClick={dismiss}
              >
                <Glyph name="close" />
              </button>
            </div>
            <div className="lpd-cinema-view">
              <button
                type="button"
                className="lpd-cinema-stage"
                style={{ "--slide-dir": frame.direction }}
                ref={stage}
                aria-label={zoomLabel}
                aria-busy={busy}
                data-zoom={zoom}
                {...drag}
              >
                <span className="lpd-cinema-pan">{picture}</span>
              </button>
              {arrows(true)}
            </div>
            {strip}
          </>
        )}
      </dialog>
    </>
  );
}
