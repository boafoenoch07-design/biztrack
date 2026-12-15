"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, readCachedSettings, type Settings } from "@/lib/settings";
import { ViewEnvironment } from "@/types/finance";

interface EnvironmentContextValue {
  environment: ViewEnvironment;
  setEnvironment: (env: ViewEnvironment) => void;
  settings: Settings;
}

const EnvironmentContext = createContext<EnvironmentContextValue | undefined>(undefined);

export function EnvironmentProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironmentState] = useState<ViewEnvironment>("personal");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const userSwitchedRef = useRef(false);

  useEffect(() => {
    const initial = readCachedSettings();
    setSettings(initial);
    if (!userSwitchedRef.current) {
      setEnvironmentState(initial.defaultEnvironment);
    }

    const onUpdate = () => {
      setSettings(readCachedSettings());
    };
    window.addEventListener("biztrack:settings-updated", onUpdate);
    return () => window.removeEventListener("biztrack:settings-updated", onUpdate);
  }, []);

  function setEnvironment(env: ViewEnvironment) {
    userSwitchedRef.current = true;
    setEnvironmentState(env);
  }

  return (
    <EnvironmentContext.Provider value={{ environment, setEnvironment, settings }}>
      {children}
    </EnvironmentContext.Provider>
  );
}

export function useEnvironment() {
  const ctx = useContext(EnvironmentContext);
  if (!ctx) {
    throw new Error("useEnvironment must be used within EnvironmentProvider");
  }
  return ctx;
}
