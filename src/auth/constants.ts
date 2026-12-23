/**
 * Secret that signs and verifies PMU user tokens. There is deliberately no
 * fallback: a missing secret must stop the service at startup.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}
