// Color mapping for wordform feature badges across the platform
// Groups provided:
// - lexical features: diac, lex, stemgloss
// - pos: pos
// - clitics: keys starting with enc or prc/proc
// - obligatory features: everything else

export function getFeatureBadgeClasses(featureKey: string): string {
  const key = featureKey.toLowerCase();

  // lexical features (cool blue)
  if (key === "diac" || key === "lex" || key === "stemgloss") {
    return "bg-blue-50 text-blue-900";
  }

  // POS (distinct magenta)
  if (key === "pos") {
    return "bg-fuchsia-50 text-fuchsia-900";
  }

  // clitics (enc*/prc*/proc*)
  if (
    key.startsWith("enc") ||
    key.startsWith("prc") ||
    key.startsWith("proc")
  ) {
    return "bg-amber-50 text-amber-900";
  }

  // obligatory features (default)
  return "bg-slate-50 text-slate-900";
}
