/**
 * Voer `run` uit als de pagina geladen is en de browser even niets te doen heeft (taak 7 deel 2: motion voor het slepen
 * in Mijn reis komt pas na de LCP binnen). Zonder `requestIdleCallback` (Safari) na een korte pauze. Geeft een
 * opruimfunctie terug voor `useEffect`.
 */
export function afterLoad(run: () => void, win: Window = window): () => void {
  let idle: number | undefined;
  let timer: number | undefined;
  const go = () => {
    if (typeof win.requestIdleCallback === "function") idle = win.requestIdleCallback(run, { timeout: 2000 });
    else timer = win.setTimeout(run, 500);
  };
  if (win.document.readyState === "complete") go();
  else win.addEventListener("load", go, { once: true });
  return () => {
    win.removeEventListener("load", go);
    if (idle !== undefined) win.cancelIdleCallback(idle);
    if (timer !== undefined) win.clearTimeout(timer);
  };
}
