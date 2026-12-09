/**
 * Cookiekeuze buiten React: de sleutels en versies die `store.ts` en `cookie-banner.tsx` gebruiken, plus een klein
 * inline script dat vóór de eerste weergave beslist of de cookiebalk uit de HTML weg moet (taak 8, 9 december 2026).
 *
 * Waarom: de balk kwam pas na de hydratatie in beeld (op 4G ±3,3 s). Op zoeken was hij voor een nieuwe bezoeker het
 * grootste element en dus de LCP. Nu staat hij in de HTML en verft hij met de eerste weergave; dit script verbergt
 * hem meteen voor wie al gekozen heeft, op beheer en op de start zolang de welkomstuitleg nog komt. Na de hydratatie
 * beslist `CookieBanner` zoals altijd; beide volgen dezelfde regel (tests/cookie-keuze.test.ts).
 */

/** Verhoog alleen als de cookievraag echt verandert: dan vraagt de site iedereen opnieuw */
export const CONSENT_VERSION = "2026-10";
export const CONSENT_KEY = "vrijstaan:toestemming";
export const WELCOME_KEY = "vrijstaan:welkom";
/** Attribuut op <html>: de balk uit de HTML blijft verborgen tot React beslist */
export const NO_BANNER_ATTR = "data-geen-cookiebalk";
/** Attribuut op de balk zolang die uit de HTML komt (vóór de hydratatie) */
export const EARLY_BANNER_ATTR = "data-cookiebalk-vooraf";

/**
 * Dezelfde regel als `CookieBanner` (zonder de knop Cookie-instellingen, die pas na de hydratatie kan): geen balk op
 * beheer, niet als er een keuze met de huidige versie is, en niet op de start als er nog geen keuze is en de welkomst-
 * uitleg nog niet gezien is (die komt eerst). `consent` en `welcome` zijn de geparste waarden uit localStorage.
 */
export function bannerHidden(path: string, consent: unknown, welcome: unknown): boolean {
  const hasConsent = !!consent && typeof consent === "object" && typeof (consent as { id?: unknown }).id === "string";
  if (path.startsWith("/admin")) return true;
  if (hasConsent && (consent as { version?: unknown }).version === CONSENT_VERSION) return true;
  return path === "/" && !hasConsent && typeof welcome !== "string";
}

/**
 * Inline in <head>, vóór de balk in de HTML staat: `bannerHidden` als gewone JavaScript (geen toString van de functie,
 * die verwijst naar constanten in deze module). De test draait dit script naast `bannerHidden` op dezelfde gevallen.
 * Faalt de opslag (privévenster, geblokkeerd), dan blijft de balk staan, net als na de hydratatie.
 */
export const COOKIE_BANNER_SCRIPT = `(function(){function r(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}try{var p=location.pathname,c=r(${JSON.stringify(CONSENT_KEY)}),w=r(${JSON.stringify(WELCOME_KEY)}),h=!!c&&typeof c==="object"&&typeof c.id==="string";if(p.indexOf("/admin")===0||(h&&c.version===${JSON.stringify(CONSENT_VERSION)})||(p==="/"&&!h&&typeof w!=="string"))document.documentElement.setAttribute(${JSON.stringify(NO_BANNER_ATTR)},"")}catch(e){}})()`;
