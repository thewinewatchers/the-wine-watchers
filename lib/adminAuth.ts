import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

export const ADMIN_COOKIE_NAME = "tww_admin_session";

export const ADMIN_SESSION_DURATION = 8 * 60 * 60;

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || !/^[a-f0-9]{128}$/i.test(secret)) {
    throw new Error("Configuration de session invalide.");
  }

  return secret;
}

function safeEqual(a: string, b: string): boolean {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  if (first.length !== second.length) {
    return false;
  }

  return timingSafeEqual(first, second);
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const storedHash = process.env.ADMIN_PASSWORD_HASH;

  if (!expectedUsername || !storedHash) {
    return false;
  }

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    username.length > 256 ||
    password.length > 1024
  ) {
    return false;
  }

  const [salt, expectedHash] = storedHash.split(":");

  if (
    !salt ||
    !expectedHash ||
    !/^[a-f0-9]{64}$/i.test(salt) ||
    !/^[a-f0-9]{128}$/i.test(expectedHash)
  ) {
    return false;
  }

  const derivedKey = await new Promise<Buffer>(
    (resolve, reject) => {
      scrypt(password, salt, 64, (error, key) => {
        if (error) {
          reject(error);
        } else {
          resolve(key);
        }
      });
    }
  );

  const usernameValid = safeEqual(
    username,
    expectedUsername
  );

  const passwordValid = safeEqual(
    derivedKey.toString("hex"),
    expectedHash
  );

  return usernameValid && passwordValid;
}

function signSession(payload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

export function createAdminSession(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: "admin",
      exp:
        Math.floor(Date.now() / 1000) +
        ADMIN_SESSION_DURATION,
      nonce: randomBytes(32).toString("hex"),
    })
  ).toString("base64url");

  return `${payload}.${signSession(payload)}`;
}

export function verifyAdminSession(
  token?: string | null
): boolean {
  if (!token || token.length > 2048) {
    return false;
  }

  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return false;
    }

    const [payload, signature] = parts;

    if (!payload || !signature) {
      return false;
    }

    const expectedSignature = signSession(payload);

    if (!safeEqual(signature, expectedSignature)) {
      return false;
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    return (
      session.role === "admin" &&
      typeof session.exp === "number" &&
      Number.isFinite(session.exp) &&
      session.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: ADMIN_SESSION_DURATION,
  };
}