import { prisma } from "@/lib/db";
import {
  createSession,
  currentAdmin,
  destroySession,
  verifyPassword,
} from "@/lib/auth";
import { ensureDefaults } from "@/lib/settings";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await currentAdmin();
    return json({ admin: admin ? { username: admin.username } : null });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.action === "logout") {
      await destroySession();
      return json({ ok: true });
    }
    await ensureDefaults();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");
    const user = await prisma.adminUser.findUnique({ where: { username } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return json({ error: "Wrong username or password." }, 401);
    }
    await createSession(user.id);
    return json({ ok: true, username: user.username });
  } catch (error) {
    return errorResponse(error);
  }
}
