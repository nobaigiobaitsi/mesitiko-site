import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { normalizePath } from "../lib/routing.js";

// This component is only used for same-site page links in the header and footer.
// The three pins in the loft keep their own camera animation.
export function MenuLink({ to, onClick, ...props }) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const afterCommit = useRef(null);

  // The header remounts on navigation, but the footer can stay mounted.
  // In both cases wait for the router to commit before taking the new snapshot.
  useEffect(
    () => () => {
      afterCommit.current?.();
      afterCommit.current = null;
    },
    [pathname],
  );

  function follow(event) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (props.target && props.target !== "_self") ||
      props.download != null ||
      props.reloadDocument
    )
      return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (normalizePath(to) === normalizePath(pathname)) {
      // Following the current page from the footer should still take us up.
      if (!search && !hash) event.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      return;
    }

    const root = document.documentElement;
    if (reduced || root.dataset.leafFlight || root.dataset.leafMenu) return;

    if (typeof document.startViewTransition !== "function") {
      afterCommit.current = () => {
        const content = document.querySelector("#main-content > div");
        // The loft sets its return animation in a layout effect after mount.
        // Check the final DOM just before paint to avoid a second animation.
        window.requestAnimationFrame(() => {
          if (
            !content?.isConnected ||
            content.querySelector("[data-returning]")
          )
            return;
          content.animate?.(
            [
              { opacity: 0.3, transform: "translateY(10px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 320, easing: "ease-out" },
          );
        });
      };
      return;
    }

    const link = event.currentTarget;
    const atTop = link.closest(".leaf-header") && window.scrollY < 2;
    root.dataset.leafMenu = atTop ? "header" : "page";
    const clear = () => {
      delete root.dataset.leafMenu;
    };
    try {
      const transition = document.startViewTransition(() => {
        if (!link.isConnected) return;
        return new Promise((resolve) => {
          const guard = window.setTimeout(resolve, 750);
          afterCommit.current = () => {
            window.clearTimeout(guard);
            resolve();
          };
          navigate(to);
        });
      });
      event.preventDefault();
      transition.finished.then(clear, clear);
    } catch {
      // Let the ordinary React Router link handle this navigation.
      clear();
    }
  }

  return <Link {...props} to={to} onClick={follow} />;
}
