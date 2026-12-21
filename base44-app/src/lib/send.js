"use client";
import { postBooking } from "@/lib/forms-client";
/** Sender en henvendelse (kontakt, booking, brugte ure, "er uret i butikken"). Returnerer true, når den er gemt */
export async function sendInquiry(data) {
    try {
        const r = await postBooking({ ...data, consent: true });
        return !!r.ok;
    }
    catch {
        return false;
    }
}
