import { randomInt } from "crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

function randomBlock(length: number): string {
  let block = "";
  for (let i = 0; i < length; i++) {
    block += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return block;
}

/**
 * Gera um código no formato PREFIXO-XXXX-XXXX (ex.: SOF4-TDTR-GLA8),
 * usado em todos os códigos secretos físicos da experiência.
 */
export function generateSecretCode(prefix: string): string {
  return `${prefix}-${randomBlock(4)}-${randomBlock(4)}`;
}
