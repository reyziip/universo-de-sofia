import { NextResponse } from "next/server";
import { AUDIT_COOKIE_NAME } from "@/lib/session/auditAuth";

/** Encerramento manual da sessão administrativa desta área (seção 4). */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(AUDIT_COOKIE_NAME);
  return response;
}
