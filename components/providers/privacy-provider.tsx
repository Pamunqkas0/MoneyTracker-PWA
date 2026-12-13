"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { triggerHaptic } from "@/lib/haptics";
import { formatCurrency } from "@/lib/utils";

const STORAGE_KEY = "moneytracker:privacy-mode";
export const PRIVACY_MASK = "*****";

interface PrivacyContextValue {
  isPrivacyMode: boolean;
  togglePrivacyMode: () => void;
  setPrivacyMode: (value: boolean) => void;
  formatMoney: (amount: number, compact?: boolean) => string;
}

const PrivacyContext = createContext<PrivacyContextValue>({
  isPrivacyMode: false,
  togglePrivacyMode: () => {},
  setPrivacyMode: () => {},
  formatMoney: (amount, compact = false) => formatCurrency(amount, compact),
});

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        setIsPrivacyMode(true);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  const setPrivacyMode = useCallback((value: boolean) => {
    setIsPrivacyMode(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const togglePrivacyMode = useCallback(() => {
    triggerHaptic("light");
    setPrivacyMode(!isPrivacyMode);
  }, [isPrivacyMode, setPrivacyMode]);

  const formatMoney = useCallback(
    (amount: number, compact = false) =>
      isPrivacyMode ? PRIVACY_MASK : formatCurrency(amount, compact),
    [isPrivacyMode]
  );

  return (
    <PrivacyContext.Provider
      value={{ isPrivacyMode, togglePrivacyMode, setPrivacyMode, formatMoney }}
    >
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
