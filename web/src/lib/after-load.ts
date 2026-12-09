/**
 * Voer `run` uit als de pagina geladen is en de browser even niets te doen heeft (taak 7 deel 2: motion voor het slepen
 * in Mijn reis komt pas na de LCP binnen). Zonder `requestIdleCallback` (Safari) na een korte pauze. Hangt `load` op een
 * trage foto of kaarttegel, dan toch na `maxWaitMs`. Geeft een opruimfunctie terug voor `useEffect`.
 */
export function afterLoad(run: () => void, win: Window = window, maxWaitMs = 5000): () => void {
  let idle: number | undefined;
  let timer: number | undefined;
  let cap: number | undefined;
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    win.removeEventListener("load", go);
    if (cap !== undefined) win.clearTimeout(cap);
    if (typeof win.requestIdleCallback === "function") idle = win.requestIdleCallback(run, { timeout: 2000 });
    else timer = win.setTimeout(run, 500);
  };
  if (win.document.readyState === "complete") go();
  else {
    win.addEventListener("load", go, { once: true });
    cap = win.setTimeout(go, maxWaitMs);
  }
  return () => {
    win.removeEventListener("load", go);
    if (cap !== undefined) win.clearTimeout(cap);
    if (idle !== undefined) win.cancelIdleCallback(idle);
    if (timer !== undefined) win.clearTimeout(timer);
  };
}
