import { cookies } from "next/headers";
import { callbackUrl, connectRequest, sameOrigin } from "@/lib/connect";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

// The Allow button of /connect: hands this browser's admin session to the MCP's listener on
// 127.0.0.1, after checking the form came from this dashboard and the session is still valid.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request.headers)) return new Response(null, { status: 403 });
  const form = await request.formData();
  const ask = connectRequest(form.get("port"), form.get("state"));
  if (!ask) return new Response(null, { status: 400 });

  const session = (await cookies()).get("gg_admin")?.value;
  const me = session
    ? await fetch(`${API_URL}/api/admin/auth/me`, {
        headers: { Accept: "application/json", Cookie: `gg_admin=${encodeURIComponent(session)}` },
        cache: "no-store",
      }).catch(() => null)
    : null;
  if (!session || !me?.ok) return Response.redirect(new URL("/login", request.url), 303);

  return new Response(null, {
    status: 303,
    headers: { Location: callbackUrl(ask.port, ask.state, session), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
