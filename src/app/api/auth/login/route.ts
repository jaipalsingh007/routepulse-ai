import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { metric } from "@vercel/functions";
import { repository } from "@/lib/data/repository";
import { loginSchema } from "@/lib/validation/schemas";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      metric("auth.login", 1, { outcome: "validation_error" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials format" },
        { status: 400 }
      );
    }

    const user = repository.findUserByEmail(parsed.data.email);
    if (!user || !user.active) {
      metric("auth.login", 1, { outcome: "unauthorized" });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      metric("auth.login", 1, { outcome: "invalid_password" });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      avatarColor: user.avatarColor,
    };

    const isHttps =
      request.url.startsWith("https://") ||
      request.headers.get("x-forwarded-proto") === "https";

    const token = await signSessionToken(sessionUser);
    const response = NextResponse.json({ user: sessionUser });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    metric("auth.login", 1, { outcome: "success", role: user.role });
    return response;
  } catch {
    metric("auth.login", 1, { outcome: "error" });
    return NextResponse.json({ error: "Unable to sign in" }, { status: 500 });
  } finally {
    metric("auth.login_duration_ms", performance.now() - startedAt);
  }
}
