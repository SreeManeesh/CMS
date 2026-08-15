import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ENCRYPTED_PII_PATTERN = /^[a-f0-9]{32}:[a-f0-9]+$/i;

/** Hide raw AES ciphertext if it leaks to the UI */
export function formatPiiDisplay(value?: string | null, fallback = "Unavailable"): string {
  if (!value) return fallback;
  if (ENCRYPTED_PII_PATTERN.test(value)) return fallback;
  return value;
}

/** User-friendly date/time for template lists and audit views */
export function formatTemplateDate(date?: string | null): string {
  return formatDateTime(date);
}

/** Consistent date/time formatting across the application */
export function formatDateTime(date?: string | null, fallback = "—"): string {
  if (!date) return fallback;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return String(date);
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
