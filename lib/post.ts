/** Send JSON or a form to our own server, and throw its friendly message if it fails. */
export async function post<T>(url: string, body: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
