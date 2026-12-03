/** Tekst veilig in HTML of XML zetten (inhoud en attributen tussen dubbele aanhalingstekens) */
export const escapeMarkup = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
