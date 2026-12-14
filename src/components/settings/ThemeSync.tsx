"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { applyAppearance, cacheSettings, parseSettings, readCachedSettings } from "@/lib/settings";

export default function ThemeSync() {
  useEffect(() => {
    const apply = () => applyAppearance(readCachedSettings());
    apply();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);

    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!active || !data.user) return;
        const s = parseSettings(data.user.user_metadata?.settings);
        cacheSettings(s);
        applyAppearance(s);
      })
      .catch(() => {});

    return () => {
      active = false;
      mq.removeEventListener("change", apply);
    };
  }, []);

  return null;
}
