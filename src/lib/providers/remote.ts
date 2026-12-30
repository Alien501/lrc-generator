const ENTITIES: Record<string, string> = {
  "&quot;": '"',
  "&amp;": "&",
  "&#39;": "'",
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
};

/** Some providers send titles with HTML entities still in them. */
export const decodeEntities = (text = "") => text.replace(/&(quot|amp|#39|apos|lt|gt);/g, (e) => ENTITIES[e]);

export const CLIENT_NAME = "LRC Generator Web (https://github.com/Alien501/lrc-generator)";

/** The provider asked for fewer requests. */
export class ProviderBusyError extends Error {}

/** GET with readable failures; null on 404. */
export async function getText(url: string, provider: string, headers: Record<string, string> = {}) {
  let response: Response;
  try {
    response = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error(`${provider} could not be reached.`);
  }
  if (response.status === 404) return null;
  if (response.status === 429) throw new ProviderBusyError(`${provider} is busy. Try again in a minute.`);
  if (!response.ok) throw new Error(`${provider} answered ${response.status}.`);
  return response.text();
}

export async function getJson<T>(url: string, provider: string, headers?: Record<string, string>) {
  const text = await getText(url, provider, headers);
  return text == null ? null : (JSON.parse(text) as T);
}
