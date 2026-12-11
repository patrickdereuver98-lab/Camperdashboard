// Gedeelde opmaak voor de tabellen van Mission Control (30b). `relative` op het kader houdt de sr-only-kop "Acties"
// (position: absolute) binnen het scrollkader; zonder dat scrolde de hele pagina op 390 px zijwaarts (gemeten 251 tot 272 px).
// Tabellen zonder knop of link (Logboeken, Updates) krijgen role="region" en tabIndex={0}, zodat het toetsenbord ze kan
// scrollen; in Triage Inbox en Kandidaten staan knoppen en links waarop de focus het kader al meeschuift.
export const th = "px-2 py-1.5 text-left font-semibold text-muted";
export const td = "px-2 py-1.5 align-top";
export const table = "w-full min-w-[56rem] border-collapse text-sm";
export const wrap = "relative overflow-x-auto rounded-lg bg-surface outline-1 outline-line outline";

export const show = (v: unknown) => (v === null || v === undefined ? "onbekend" : v === true ? "ja" : v === false ? "nee" : typeof v === "string" ? v : JSON.stringify(v));
