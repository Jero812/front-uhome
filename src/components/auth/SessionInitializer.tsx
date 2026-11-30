"use client";

import { useEffect } from "react";

import { useSessionStore } from "@/stores/useSessionStore";

/** Carga en el store la sesión guardada en el navegador. */
export function SessionInitializer() {
  const hydrate = useSessionStore((state) => state.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return null;
}
