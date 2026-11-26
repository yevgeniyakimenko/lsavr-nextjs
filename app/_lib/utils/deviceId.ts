const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Returns the header value if it is a well-formed device ID, else null */
export function parseDeviceId(raw: string | null | undefined): string | null {
  return raw && UUID_V4_REGEX.test(raw) ? raw : null
}
