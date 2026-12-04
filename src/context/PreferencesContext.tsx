"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AgentId, CurrencyCode } from "@/lib/constants";
import { DEFAULT_AGENT_ID, isAgentId } from "@/lib/agents";
import { BUYING_AGENTS } from "@/lib/agents";
import { initialCurrency } from "@/lib/currency";

type PreferencesContextValue = {
  currency: CurrencyCode;
  agentId: AgentId;
  setCurrency: (currency: CurrencyCode) => void;
  setAgentId: (agentId: AgentId) => void;
  agents: typeof BUYING_AGENTS;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);
const STORAGE_KEY = "litbuyfinds-preferences";

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");
  const [agentId, setAgentIdState] = useState<AgentId>(DEFAULT_AGENT_ID);
  const [currencyChosen, setCurrencyChosen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let parsed: { currency?: CurrencyCode; currencyChosen?: boolean; agentId?: AgentId } | null =
      null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) parsed = JSON.parse(stored);
    } catch {
      // ignore
    }
    if (parsed?.agentId && isAgentId(parsed.agentId)) setAgentIdState(parsed.agentId);
    let timeZone: string | undefined;
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // ignore: falls back to USD
    }
    const initial = initialCurrency(parsed, timeZone);
    setCurrencyState(initial.currency);
    setCurrencyChosen(initial.chosen);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      STORAGE_KEY,
      // The automatic default is not saved, so it is worked out again on each visit.
      JSON.stringify(currencyChosen ? { currency, currencyChosen, agentId } : { agentId })
    );
  }, [currency, currencyChosen, agentId, hydrated]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    setCurrencyChosen(true);
  }, []);

  const setAgentId = useCallback((next: AgentId) => {
    setAgentIdState(next);
  }, []);

  const value = useMemo(
    () => ({
      currency,
      agentId,
      setCurrency,
      setAgentId,
      agents: BUYING_AGENTS,
    }),
    [currency, agentId, setCurrency, setAgentId]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
}
