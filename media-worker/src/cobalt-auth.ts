/** The internal Cobalt key must never be forwarded to a media provider. */
export function cobaltHeaders(target: string, api: string, key?: string): Record<string, string> {
  return key && new URL(target).origin === new URL(api).origin
    ? { Authorization: `Api-Key ${key}` } : {};
}
