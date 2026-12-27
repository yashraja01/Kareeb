import { KEY_HEADER, loadKey } from "./key";

/** Send JSON or a form to our own server, and throw its friendly message if it fails. */
export async function post<T>(url: string, body: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  const key = loadKey();
  const res = await fetch(url, {
    method: "POST",
    headers: { ...(key && { [KEY_HEADER]: key }), ...(!isForm && { "Content-Type": "application/json" }) },
    body: isForm ? body : JSON.stringify(body),
  }).catch(() => { throw new Error("I can't reach the internet. Check your connection and try again."); });
  const data = await res.json().catch(() => null); // a busy host may answer with a web page
  if (!res.ok || !data) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
