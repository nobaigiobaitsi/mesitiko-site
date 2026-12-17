import { useEffect, useId, useRef } from "react";

export function PhoneSheet({ title, lang, children, onDismiss }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="lp-sheet"
      aria-labelledby={titleId}
      onCancel={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div className="lp-panel">
        <div className="lp-sheet-head">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={lang === "el" ? "Κλείσιμο" : "Close"}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
