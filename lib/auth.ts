import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { AppUser } from "@/lib/auth-types";

const cookieName = "gather-session";
const sessionDuration = 60 * 60 * 24 * 7;

type SessionPayload = AppUser & { expiresAt: number };

export function getAuthConfigurationError() {
  const requiredValues = [
    process.env.ADMIN_USERNAME,
    process.env.ADMIN_PASSWORD,
    process.env.USER_USERNAME,
    process.env.USER_PASSWORD,
    process.env.SESSION_SECRET,
  ];

  if (requiredValues.some((value) => !value)) {
    return "Set ADMIN_USERNAME, ADMIN_PASSWORD, USER_USERNAME, USER_PASSWORD, and SESSION_SECRET in your local environment.";
  }
  if (process.env.SESSION_SECRET!.length < 32) {
    return "SESSION_SECRET must be at least 32 characters.";
  }
  if (process.env.ADMIN_USERNAME === process.env.USER_USERNAME) {
    return "Admin and user accounts must have different usernames.";
  }

  return null;
}

function constantTimeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function isAccountStillConfigured(user: AppUser) {
  return user.role === "admin"
    ? user.username === process.env.ADMIN_USERNAME
    : user.username === process.env.USER_USERNAME;
}

export function authenticateUser(username: string, password: string): AppUser | null {
  if (getAuthConfigurationError()) return null;

  const accounts: Array<AppUser & { password: string }> = [
    {
      username: process.env.ADMIN_USERNAME!,
      password: process.env.ADMIN_PASSWORD!,
      role: "admin",
    },
    {
      username: process.env.USER_USERNAME!,
      password: process.env.USER_PASSWORD!,
      role: "user",
    },
  ];

  return (
    accounts.find(
      (account) => {
        const usernameMatches = constantTimeEqual(username, account.username);
        const passwordMatches = constantTimeEqual(password, account.password);
        return usernameMatches && passwordMatches;
      },
    ) ?? null
  );
}

function sign(payload: string) {
  return createHmac("sha256", process.env.SESSION_SECRET!)
    .update(payload)
    .digest("base64url");
}

export async function createUserSession(user: AppUser) {
  const payload: SessionPayload = {
    ...user,
    expiresAt: Date.now() + sessionDuration * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${encoded}.${sign(encoded)}`;

  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    maxAge: sessionDuration,
    path: "/",
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getCurrentUser(): Promise<AppUser | null> {
  if (getAuthConfigurationError()) return null;
  const secret = process.env.SESSION_SECRET!;

  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;

  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra) return null;

  const expected = createHmac("sha256", secret).update(encoded).digest();
  const supplied = Buffer.from(signature, "base64url");
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      typeof payload.username !== "string" ||
      (payload.role !== "admin" && payload.role !== "user") ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Date.now()
    ) {
      return null;
    }

    const user: AppUser = {
      username: payload.username,
      role: payload.role,
    };
    return isAccountStillConfigured(user) ? user : null;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      response: Response.json({ error: "Sign in to continue." }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      user: null,
      response: Response.json(
        { error: "Administrator access is required." },
        { status: 403 },
      ),
    };
  }
  return { user, response: null };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      response: Response.json({ error: "Sign in to continue." }, { status: 401 }),
    };
  }
  if (user.role !== "user") {
    return {
      user: null,
      response: Response.json(
        { error: "A user account is required to submit an event." },
        { status: 403 },
      ),
    };
  }
  return { user, response: null };
}
