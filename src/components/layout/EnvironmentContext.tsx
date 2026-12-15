"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, readCachedSettings, type Settings } from "@/lib/settings";
import {
  cacheBusinessId,
  createBusiness,
  getBusinesses,
  readCachedBusinessId,
} from "@/services/businesses";
import { BusinessWorkspace, ViewEnvironment } from "@/types/finance";

interface EnvironmentContextValue {
  environment: ViewEnvironment;
  setEnvironment: (env: ViewEnvironment) => void;
  settings: Settings;
  businesses: BusinessWorkspace[];
  activeBusinessId: string;
  setActiveBusinessId: (id: string) => void;
  addBusiness: (name: string) => Promise<void>;
}

const EnvironmentContext = createContext<EnvironmentContextValue | undefined>(undefined);

export function EnvironmentProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironmentState] = useState<ViewEnvironment>("personal");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [businesses, setBusinesses] = useState<BusinessWorkspace[]>([]);
  const [activeBusinessId, setActiveBusinessIdState] = useState("");
  const userSwitchedRef = useRef(false);

  useEffect(() => {
    const initial = readCachedSettings();
    setSettings(initial);
    if (!userSwitchedRef.current) {
      setEnvironmentState(initial.defaultEnvironment);
    }

    let active = true;
    async function loadBusinesses() {
      try {
        let list = await getBusinesses();
        if (active && list.length === 0) {
          const fallbackName = initial.businessName.trim() || "My Business";
          await createBusiness(fallbackName);
          list = await getBusinesses();
        }
        if (!active) return;
        setBusinesses(list);
        const cachedId = readCachedBusinessId();
        const match = list.find((b) => b.id === cachedId) ?? list[0];
        if (match) {
          setActiveBusinessIdState(match.id);
          cacheBusinessId(match.id);
        }
      } catch {
        // Ignore if signed out or migration not run yet
      }
    }
    void loadBusinesses();

    const onUpdate = () => {
      setSettings(readCachedSettings());
    };
    window.addEventListener("biztrack:settings-updated", onUpdate);
    return () => {
      active = false;
      window.removeEventListener("biztrack:settings-updated", onUpdate);
    };
  }, []);

  function setEnvironment(env: ViewEnvironment) {
    userSwitchedRef.current = true;
    setEnvironmentState(env);
  }

  function setActiveBusinessId(id: string) {
    setActiveBusinessIdState(id);
    cacheBusinessId(id);
  }

  async function addBusiness(name: string) {
    const newId = await createBusiness(name);
    const list = await getBusinesses();
    setBusinesses(list);
    setActiveBusinessIdState(newId);
    cacheBusinessId(newId);
  }

  return (
    <EnvironmentContext.Provider
      value={{
        environment,
        setEnvironment,
        settings,
        businesses,
        activeBusinessId,
        setActiveBusinessId,
        addBusiness,
      }}
    >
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
