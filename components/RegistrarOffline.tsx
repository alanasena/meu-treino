"use client";

import { useEffect } from "react";

// Liga o modo offline: o app guarda os próprios arquivos (e os GIFs já vistos)
// no celular e abre mesmo sem internet
export default function RegistrarOffline() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
