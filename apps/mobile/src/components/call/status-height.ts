/**
 * The height reserved for a call status line. One line normally; at large text sizes the line may
 * wrap to two, so the room scales with the system font scale and nothing below it jumps.
 */
export function statusLineMinHeight(fontSize: number, fontScale: number): number {
  const lines = fontScale > 1.3 ? 2 : 1;
  return Math.ceil(fontSize * 1.3 * Math.max(1, fontScale) * lines);
}
