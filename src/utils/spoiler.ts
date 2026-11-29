export function isSpoilerMasked(
  spoilerLevel: 0 | 1 | 2,
  spoilerGuardEnabled: boolean,
  revealedIds: Record<string, boolean>,
  itemId: string,
): boolean {
  if (!spoilerGuardEnabled) return false;
  if (spoilerLevel === 0) return false;
  return !revealedIds[itemId];
}
