// Vaste waarden van de kaart, los van place-map.tsx: wie alleen deze waarden nodig heeft (Mijn reis, punt kiezen) laadt
// zo niet de hele kaartcomponent en de CSS van maplibre-gl mee (taak 7 deel 3).

export const NL_BOUNDS: [[number, number], [number, number]] = [
  [3.3, 50.75],
  [7.25, 53.55],
];
/**
 * Eigen kaartstijl ("natuur & vrijheid"), gemaakt door scripts/kaartstijl.mjs op de tegels van OpenFreeMap: eigen tint
 * voor bos, heide, zand, gras en water, warme wegen, namen in het Nederlands. Verhoog `v` als de stijl verandert.
 */
export const STYLE_LIGHT = "/kaart/licht.json?v=3";
export const STYLE_DARK = "/kaart/donker.json?v=3";
