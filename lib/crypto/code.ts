import { createHmac, timingSafeEqual } from "crypto";

/**
 * Normaliza um código digitado por Sofia antes de comparar ou gerar hash:
 * remove acentos, espaços e pontuação, e ignora maiúsculas/minúsculas.
 * Ver seção 23 do documento mestre.
 */
export function normalizeCode(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
}

/**
 * Gera o hash de um código usando HMAC-SHA256 com um pepper secreto do
 * servidor (SECRET_PEPPER). O banco de dados nunca guarda o código em
 * texto puro — apenas este hash.
 */
export function hashCode(code: string): string {
  const pepper = process.env.SECRET_PEPPER;
  if (!pepper) {
    throw new Error("SECRET_PEPPER não configurado no ambiente do servidor.");
  }

  return createHmac("sha256", pepper).update(normalizeCode(code)).digest("hex");
}

/**
 * Compara um código digitado contra o hash salvo no banco. Usa
 * timingSafeEqual em vez de "===": comparar hex hashes com "===" vaza,
 * pelo tempo de resposta, quantos caracteres iniciais bateram — uma
 * pista real para quem tenta adivinhar um código por tentativa e erro.
 */
export function verifyCode(inputCode: string, storedHash: string): boolean {
  const computed = Buffer.from(hashCode(inputCode), "hex");
  const stored = Buffer.from(storedHash, "hex");

  if (computed.length !== stored.length) return false;
  return timingSafeEqual(computed, stored);
}
