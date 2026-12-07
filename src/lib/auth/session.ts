import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "routepulse_session";

function getSecretKey(): Uint8Array {
  const raw =
    process.env.AUTH_SECRET ||
    "routepulse-dev-secret-change-in-production-9f8a7c6e5d4b3a21";
  return new TextEncoder().encode(raw);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatarColor: user.avatarColor,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      id: payload.sub,
      name: String(payload.name ?? "User"),
      email: payload.email,
      role: payload.role as UserRole,
      phone: String(payload.phone ?? ""),
      avatarColor: String(payload.avatarColor ?? "#10b981"),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function hasRequiredRole(
  user: SessionUser | null,
  allowedRoles: UserRole[]
): boolean {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}
