"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * Render modal overlays directly into document.body so ancestor transforms,
 * animations, or sticky headers never clip or cover fixed-position modals.
 */
export function ModalPortal({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) return null;
  return createPortal(children, document.body);
}

interface ResponsiveModalShellProps {
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  cardClassName?: string;
}

/**
 * Wrapper modal yang otomatis menyesuaikan tinggi area visualViewport saat
 * keyboard smartphone muncul, serta menggulirkan input yang sedang difokuskan
 * agar form & tombol simpan tidak terpotong di balik keyboard.
 */
export function ResponsiveModalShell({
  onClose,
  children,
  maxWidthClass = "max-w-md",
  zIndexClass = "z-[80]",
  cardClassName = "rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6",
}: ResponsiveModalShellProps) {
  const [viewportBox, setViewportBox] = useState<{
    height: number;
    offsetTop: number;
  } | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      setViewportBox({
        height: Math.round(vv.height),
        offsetTop: Math.round(vv.offsetTop),
      });
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  function handleFocusCapture(e: React.FocusEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT")
    ) {
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 140);
    }
  }

  return (
    <ModalPortal>
      <div
        className={`fixed inset-x-0 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-4 ${zIndexClass}`}
        style={
          viewportBox
            ? {
                top: `${viewportBox.offsetTop}px`,
                height: `${viewportBox.height}px`,
              }
            : { top: 0, bottom: 0 }
        }
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          onFocusCapture={handleFocusCapture}
          className={`w-full ${maxWidthClass} max-h-full overflow-y-auto overscroll-contain ${cardClassName}`}
        >
          {children}
        </div>
      </div>
    </ModalPortal>
  );
}
