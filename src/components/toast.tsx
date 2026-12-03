"use client";

import { toast as notify, Toaster } from "sonner";
import { toArabic } from "@/i18n/translate";

/**
 * One short message at the bottom of the screen: `toast("Price published and logged")`.
 * With `action`, it carries a button and stays longer (a live alert: "Open order").
 */
export function toast(message: string, action?: { label: string; onClick: () => void }): void {
  // Called from event handlers, where no hook can be used: the page itself says which language it is in.
  const ar = document.documentElement.lang === "ar";
  const text = ar ? toArabic(message) : message;
  // A long sentence (an error) stays long enough to be read.
  const duration = action ? 8000 : text.length > 40 ? 5000 : 2400;
  notify(text, {
    duration,
    ...(action ? { action: { label: ar ? toArabic(action.label) : action.label, onClick: action.onClick } } : {}),
  });
}

/** Mounted once, by the shell and by the sign-in page. */
export function Toast() {
  return (
    <Toaster
      theme="light"
      position="bottom-center"
      toastOptions={{
        classNames: { toast: "!bg-navy-deep !text-gold-light !border-transparent !rounded-xl !font-sans !shadow-lg" },
      }}
    />
  );
}
