// Whose Sarvam credits are used. Visitors bring their own key, which stays in their browser.
const STORED = "kareeb-key";
export const KEY_HEADER = "x-sarvam-key";
export const looksLikeKey = (key: string) => /^[\w-]{20,100}$/.test(key);

/** The key in .env.local is for your own computer. The public site on Vercel never uses it. */
export const sharedKey = () => (process.env.VERCEL ? "" : (process.env.SARVAM_API_KEY ?? ""));

export function loadKey(): string {
  try {
    return localStorage.getItem(STORED) ?? "";
  } catch {
    return "";
  }
}
export const saveKey = (key: string) => (key ? localStorage.setItem(STORED, key) : localStorage.removeItem(STORED));
