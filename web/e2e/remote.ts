/**
 * Draait de suite tegen een echte site (E2E_BASE_URL), dan slaan specs met een nagemaakte inlogsessie of schrijfacties
 * zich over: één onbeschermde aanroep zou echt schrijven. Elk bestand dat `./session` gebruikt hoort in deze lijst.
 */
export const SKIP_ON_REMOTE =
  /(a11y|admin-[a-z-]+|auth|correction|departure-call|moderation|photos|place-decision|plek-aanmelden|review|shared|vehicle)\.spec\.ts$/;
