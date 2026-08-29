import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Autenticação do painel /admin: uma senha única (sem e-mail, sem usuário),
 * guardada em ADMIN_PASSWORD. Substitui o antigo login via Supabase Auth.
 * O cookie guarda um token derivado da senha + pepper — se a senha mudar
 * no .env, sessões antigas ficam inválidas automaticamente.
 */
export const ADMIN_COOKIE_NAME = "sofia_admin";

function sign(value: string): string {
  const pepper = process.env.SECRET_PEPPER;
  if (!pepper) {
    throw new Error("SECRET_PEPPER não configurado no ambiente do servidor.");
  }
  return createHmac("sha256", pepper).update(value).digest("hex");
}

function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD não configurada no ambiente do servidor.");
  }
  return password;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export function verifyAdminPassword(input: string): boolean {
  return safeEqual(sign(input), sign(getAdminPassword()));
}

/** Valor determinístico esperado no cookie de sessão do admin. */
export function adminSessionToken(): string {
  return sign(getAdminPassword());
}

/**
 * Confere o valor bruto do cookie de admin — usado tanto aqui quanto no
 * proxy.ts (que lê `request.cookies` diretamente, sem acesso ao
 * `cookies()` de `next/headers`, exclusivo de Server Component/Action).
 * Proxy roda em runtime Node.js por padrão nesta versão do Next.js, então
 * o mesmo `crypto` do Node funciona sem adaptação nenhuma.
 */
export function verifyAdminCookieToken(value: string | undefined): boolean {
  if (!value) return false;
  return safeEqual(value, adminSessionToken());
}

/** Uso em Server Components / Server Actions (cookies() do next/headers). */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminCookieToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

/**
 * Server Functions ("use server") são endpoints POST alcançáveis
 * diretamente, não só pela UI que os invoca — o layout de /admin protege
 * a navegação, mas cada Server Action precisa revalidar a sessão por si
 * mesma. Ver node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    throw new Error("Não autorizado.");
  }
}
