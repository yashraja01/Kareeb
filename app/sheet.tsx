"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

type Props = { label: string; title?: string; onClose?: () => void; children: ReactNode };

/** A white sheet that slides up over the radar. Without onClose, only its own buttons can close it. */
export function Sheet({ label, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.focus(); // not the first text box, which would open the phone's keyboard
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label}
      tabIndex={-1}
      onCancel={(e) => { e.preventDefault(); onClose?.(); }}
      onClick={(e) => e.target === ref.current && onClose?.()}
    >
      <div className="sheet-body">
        {(title || onClose) && (
          <div className="sheet-top">
            <h2>{title}</h2>
            {onClose && <button className="round quiet" aria-label="Close" onClick={onClose}><Icon name="close" /></button>}
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
