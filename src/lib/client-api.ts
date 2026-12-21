/**
 * POSTs JSON and returns the parsed answer. Throws an Error whose message can be shown
 * to the artisan as is, also when the server or the network fails without a JSON body.
 */
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your internet connection and try again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) {
    if (data?.error) throw new Error(data.error);
    if (res.status === 504) throw new Error("The AI took too long to answer. Please try again.");
    if (res.status === 413) throw new Error("That photo is too large. Please use a smaller one.");
    throw new Error(`Something went wrong (error ${res.status}). Please try again.`);
  }
  return data;
}
