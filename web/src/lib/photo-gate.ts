import { createContext, useContext, useEffect, useState } from "react";
import { afterLoad } from "./after-load";

/**
 * Foto's onder de vouw pas laden als de pagina geladen is (T5, backlog 38: start onder LCP 2,5 s). Chrome haalt
 * `loading="lazy"`-foto's die tot ±1.250 px onder het scherm staan toch meteen op. Op de start waren dat er 8 (±330 kB)
 * en die deelden de lijn met de grote foto bovenin: die kwam op 4G pas na ±3,7 s binnen. Binnen `DeferPhotosContext`
 * wacht een foto tot `load` (dan is de foto met voorrang binnen) en een rustig moment, hoogstens 5 s.
 * Een foto met `eager` wacht nooit.
 */
export const DeferPhotosContext = createContext(false);

/** Mag deze foto nu laden? Op de server en bij de eerste weergave in de browser: nee als hij moet wachten. */
export function usePhotoGate(eager: boolean): boolean {
  const wait = useContext(DeferPhotosContext) && !eager;
  const [open, setOpen] = useState(!wait);
  useEffect(() => {
    if (!wait || open) return;
    return afterLoad(() => setOpen(true));
  }, [wait, open]);
  return open || !wait;
}
