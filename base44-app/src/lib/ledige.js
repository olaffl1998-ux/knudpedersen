"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { bookableDays, meetingSlots } from "@/data/hours";
/**
 * Ledige tider til begge bookingforløb. De hentes fra serveren, som kender åbningstider, optagede tider, spærringer og varsel.
 * Kan de ikke hentes, vises åbningstiderne, og serveren kontrollerer tiden, når bookingen sendes.
 */
export function useLedige(months) {
    const [d, setD] = useState(null);
    const [henter, setHenter] = useState(true);
    const hent = useCallback(async () => {
        setHenter(true);
        try {
            const r = await fetch(`/api/ledige?m=${months}`, { cache: "no-store" });
            const x = r.ok ? (await r.json()) : null;
            setD(x?.dage ? x : null);
        }
        catch {
            setD(null);
        }
        setHenter(false);
    }, [months]);
    useEffect(() => { hent(); }, [hent]);
    const reserve = useMemo(() => Object.fromEntries(bookableDays(months).map((x) => [x.date, meetingSlots(x.y, x.m, x.d)])), [months]);
    const dage = d?.dage ?? reserve;
    const datoer = useMemo(() => new Set(Object.keys(dage)), [dage]);
    return { dage, datoer, laengde: d?.laengde ?? 60, henter: henter && !d, hent };
}
/** 60 bliver til "en time", 45 til "45 minutter" og 90 til "halvanden time" */
export const varighed = (m, en = false) => m === 60 ? (en ? "one hour" : "en time") : m === 90 ? (en ? "an hour and a half" : "halvanden time") : m % 60 === 0 ? `${m / 60} ${en ? "hours" : "timer"}` : `${m} ${en ? "minutes" : "minutter"}`;
