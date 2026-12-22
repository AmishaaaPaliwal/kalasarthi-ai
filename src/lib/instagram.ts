import "server-only";

// Posts a photo to an Instagram professional (business or creator) account through the
// Instagram Graph API content publishing flow: create a media container, wait until it's
// ready, then publish it. Needs INSTAGRAM_USER_ID and INSTAGRAM_ACCESS_TOKEN.

const HOST = process.env.INSTAGRAM_GRAPH_HOST || "graph.instagram.com";
const VERSION = process.env.INSTAGRAM_API_VERSION || "v25.0";

export const instagramConfigured = () => !!(process.env.INSTAGRAM_USER_ID && process.env.INSTAGRAM_ACCESS_TOKEN);

export class InstagramError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

async function call(path: string, params: Record<string, string>, method: "GET" | "POST" = "POST") {
  const body = new URLSearchParams({ ...params, access_token: process.env.INSTAGRAM_ACCESS_TOKEN! });
  const url = `https://${HOST}/${VERSION}/${path}`;
  const res = await fetch(method === "GET" ? `${url}?${body}` : url, {
    method,
    ...(method === "POST" ? { body } : {}),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    error?: { message?: string; code?: number; type?: string };
  };
  if (!res.ok || data.error) {
    console.error("Instagram API error", res.status, data.error);
    const code = data.error?.code;
    if (code === 190) throw new InstagramError("The Instagram access token has expired or is invalid. Create a new one and update INSTAGRAM_ACCESS_TOKEN.");
    if (code === 9 || code === 4 || code === 32) throw new InstagramError("Instagram's posting limit was reached. Please try again later.", 429);
    if (code === 9004 || code === 36001) throw new InstagramError("Instagram couldn't download the photo. It must be a public JPEG link.");
    throw new InstagramError(`Instagram said: ${data.error?.message ?? `error ${res.status}`}`);
  }
  return data;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function postPhoto(imageUrl: string, caption: string): Promise<{ mediaId: string; permalink?: string }> {
  if (!instagramConfigured()) throw new InstagramError("Instagram isn't connected on the server.", 501);
  const user = process.env.INSTAGRAM_USER_ID!;

  const container = await call(`${user}/media`, { image_url: imageUrl, caption });
  const creationId = String(container.id);

  // Photos are usually ready within seconds; give up before the serverless time limit.
  for (let i = 0; i < 12; i++) {
    const { status_code } = await call(creationId, { fields: "status_code" }, "GET");
    if (status_code === "FINISHED") break;
    if (status_code === "ERROR" || status_code === "EXPIRED") {
      throw new InstagramError("Instagram couldn't process this photo. Try a different image.");
    }
    if (i === 11) throw new InstagramError("Instagram is taking too long to process the photo. Please try again.", 504);
    await sleep(3000);
  }

  const published = await call(`${user}/media_publish`, { creation_id: creationId });
  const mediaId = String(published.id);
  const permalink = await call(mediaId, { fields: "permalink" }, "GET")
    .then((m) => (typeof m.permalink === "string" ? m.permalink : undefined))
    .catch(() => undefined);
  return { mediaId, permalink };
}

/** A public JPEG link to a product photo that Instagram's servers can download, or null if there isn't one. */
export function publicImageUrl(req: Request, id: string, imageUrl: string): string | null {
  if (/^https?:\/\//.test(imageUrl)) {
    const url = new URL(imageUrl);
    if (url.hostname === "images.unsplash.com") url.searchParams.set("fm", "jpg");
    return url.toString();
  }
  if (!imageUrl.startsWith("data:image/jpeg")) return null;
  const origin = process.env.PUBLIC_APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;
  return `${origin}/api/products/${id}/image`;
}
