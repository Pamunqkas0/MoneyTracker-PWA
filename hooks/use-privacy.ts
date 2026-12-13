"use client";

import { usePrivacy as usePrivacyContext } from "@/components/providers/privacy-provider";

export function usePrivacy() {
  const { isPrivacyMode, togglePrivacyMode } = usePrivacyContext();
  return {
    hidden: isPrivacyMode,
    toggleHidden: togglePrivacyMode,
  };
}
