import { existsSync, readFileSync } from "node:fs";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** De bewaarde tekst terug als eenvoudige HTML (of de bewaarde .html-uitsnede): één alinea per regel, een tabelrij bij " | " */
export function pagina(naam: string): string {
  // Een .html-uitsnede bewaart de opbouw waar die ertoe doet (een kopje en de tijd in losse blokken)
  const html = new URL(`./paginas/${naam}.html`, import.meta.url);
  if (existsSync(html)) return readFileSync(html, "utf8");
  const lines = readFileSync(new URL(`./paginas/${naam}.txt`, import.meta.url), "utf8").split("\n").filter(Boolean);
  const body = lines
    .map((l) => (l.includes(" | ") ? `<table><tr>${l.split(" | ").map((c) => `<td>${esc(c)}</td>`).join("")}</tr></table>` : `<p>${esc(l)}</p>`))
    .join("\n");
  return `<html><body>${body}</body></html>`;
}


/** De bewaarde uitsnede zoals hij op schijf staat (.html of .txt), voor wie zelf de HTML opbouwt */
export function ruw(naam: string): string {
  const html = new URL(`./paginas/${naam}.html`, import.meta.url);
  return readFileSync(existsSync(html) ? html : new URL(`./paginas/${naam}.txt`, import.meta.url), "utf8");
}
