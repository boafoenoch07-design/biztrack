"use client";

import { createContext, useContext, useState } from "react";
import { ViewEnvironment } from "@/types/finance";

interface EnvironmentContextValue {
  environment: ViewEnvironment;
  setEnvironment: (env: ViewEnvironment) => void;
}

const EnvironmentContext = createContext<EnvironmentContextValue | undefined>(undefined);

export function EnvironmentProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironment] = useState<ViewEnvironment>("personal");

  return (
    <EnvironmentContext.Provider value={{ environment, setEnvironment }}>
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
