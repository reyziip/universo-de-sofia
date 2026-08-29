/**
 * fetch com timeout embutido. Em redes de celular instáveis uma
 * requisição pode nunca resolver nem rejeitar sozinha — sem isso, uma
 * tela que só sabe "carregando"/"erro" fica presa em "carregando" para
 * sempre. Depois do prazo, aborta e rejeita com um erro claro.
 */
export async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = 12000
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("A conexão demorou demais para responder.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
