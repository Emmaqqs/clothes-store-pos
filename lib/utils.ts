/**
 * Returns a short, readable ticket ID from a UUID.
 * Example: "85dde08f-4543-4cdf-885c-72693268da2c" → "#85DDE08F"
 */
export function shortId(id: string): string {
  return "#" + id.replace(/-/g, "").substring(0, 8).toUpperCase();
}
