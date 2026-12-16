/**
 * Secret mixed into stored hashes (IP addresses, pairing codes and tokens).
 * Without it, an IP hash could be reversed by hashing every IPv4 address, so
 * the server refuses to run rather than fall back to an empty pepper.
 *
 * Changing it makes existing IP hashes unmatchable (the "link this device"
 * hint and rate limits use them) and invalidates pending pairing codes.
 */
export function getPepper(): string {
  const pepper = process.env.PEPPER
  if (!pepper?.trim()) {
    throw new Error(
      'PEPPER is not set. Set it to a long random secret, for example the output of `openssl rand -base64 32`, and keep it unchanged across deployments.',
    )
  }
  return pepper
}
