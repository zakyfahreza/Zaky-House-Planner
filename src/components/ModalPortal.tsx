"use client";

import { useSyncExternalStore, type ReactNode } from "react";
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
