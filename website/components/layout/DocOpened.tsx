"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

export function DocOpened() {
  useEffect(() => track("documentation_opened"), []);
  return null;
}
