import { getRolexPrice, submitInquiry, subscribeNewsletter } from "@/lib/server-fns";

/** Svarer som fetch (r.ok), så formularerne kan bruges uændret */
export async function postBooking(payload) {
  try {
    const r = await submitInquiry({ data: payload });
    // optaget: en anden nåede at booke tiden, så kunden skal vælge en ny
    return r?.optaget ? { ok: false, optaget: true } : { ok: true, kort: r?.kort || undefined };
  } catch {
    return { ok: false };
  }
}

export async function postNewsletter(payload) {
  try {
    await subscribeNewsletter({ data: payload });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export const fetchRolexPrice = (rmc) => getRolexPrice({ data: { rmc } }).catch(() => null);
