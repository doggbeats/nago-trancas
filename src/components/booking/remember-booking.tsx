"use client";

import { useEffect } from "react";
import {
  LAST_BOOKING_COOKIE,
  LAST_BOOKING_EVENT,
  LAST_BOOKING_MAX_AGE,
  LAST_BOOKING_STORAGE_KEY,
} from "@/lib/last-booking";

type RememberBookingProps = {
  code: string;
};

/**
 * Guarda o código do agendamento neste dispositivo (cookie + localStorage)
 * para que o cliente possa voltar a consultar o atendimento sem fazer login.
 */
export function RememberBooking({ code }: RememberBookingProps) {
  useEffect(() => {
    try {
      window.localStorage.setItem(LAST_BOOKING_STORAGE_KEY, code);
    } catch {
      // localStorage indisponível (modo privado); o cookie abaixo cobre o caso.
    }

    document.cookie = `${LAST_BOOKING_COOKIE}=${encodeURIComponent(code)}; path=/; max-age=${LAST_BOOKING_MAX_AGE}; samesite=lax`;
    window.dispatchEvent(new Event(LAST_BOOKING_EVENT));
  }, [code]);

  return null;
}
