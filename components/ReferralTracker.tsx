"use client";

import { useEffect } from "react";
import { saveOrderSource } from "../lib/orderSource";

export default function ReferralTracker({ source }: { source?: string }) {
  useEffect(() => {
    if (source) {
      saveOrderSource(source);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const querySource = params.get("ref") || params.get("source");
    if (querySource) {
      saveOrderSource(querySource);
    }
  }, [source]);

  return null;
}
