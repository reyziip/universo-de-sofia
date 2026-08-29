import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPassword } from "@/lib/session/adminAuth";

/**
 * Confere a senha do menu da engrenagem "Liberar" contra a mesma senha do
 * painel admin (ADMIN_PASSWORD) — sem logar como admin, só valida. Quem
 * acerta libera o botão "Começar" antes do grande dia (ver
 * lib/content/countdown.ts, guardado em localStorage no navegador).
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const password = body?.password;

  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
