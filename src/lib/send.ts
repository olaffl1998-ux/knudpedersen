"use client";

/** Sender en henvendelse (kontakt, booking, brugte ure, "er uret i butikken"). Returnerer true, når den er gemt */
export async function sendInquiry(data: Record<string, unknown>): Promise<boolean> {
  try {
    const r = await fetch("/api/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, consent: true }) });
    return !!r.ok;
  } catch {
    return false;
  }
}
