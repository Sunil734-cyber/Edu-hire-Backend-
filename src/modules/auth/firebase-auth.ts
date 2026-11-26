import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";

/**
 * Firebase ID token verification.
 *
 * The portal uses Firebase as the single source of truth for credentials, so
 * the backend never sees (or stores) a password. Instead the frontend sends the
 * Firebase ID token, which we verify against Google's public signing keys.
 * Only the public keys are needed here — no Firebase service account required.
 */
const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const jwks = createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));

export interface FirebaseIdentity {
  uid: string;
  email: string;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<FirebaseIdentity> {
  let payload;
  try {
    const verified = await jwtVerify(idToken, jwks, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
    });
    payload = verified.payload;
  } catch {
    throw new AppError("Invalid or expired sign-in token", 401);
  }

  const uid = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  if (!uid || !email) {
    throw new AppError("Sign-in token is missing an email address", 401);
  }

  return { uid, email };
}
