// "Connect the MCP": the GoldGram admin MCP on this computer asks for the signed-in staff
// member's session with one tap (tools/goldgram-admin-mcp in the workspace). The session only
// ever goes to that MCP's own listener on this computer (127.0.0.1), never to another address.

/** The MCP's loopback port and its one-time state, or null when either is not acceptable. */
export function connectRequest(port: unknown, state: unknown): { port: number; state: string } | null {
  if (typeof port !== "string" || !/^\d{4,5}$/.test(port)) return null;
  const n = Number(port);
  if (n < 1024 || n > 65535) return null;
  if (typeof state !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) return null;
  return { port: n, state };
}

/** The /connect page for a request; the sign-in page sends the staff member back to it. */
export function connectPath(ask: { port: number; state: string }): string {
  return `/connect?port=${ask.port}&state=${ask.state}`;
}

/** Where the browser goes after Allow: the token rides in the fragment, which is never sent to a server. */
export function callbackUrl(port: number, state: string, token: string): string {
  return `http://127.0.0.1:${port}/callback#state=${state}&token=${encodeURIComponent(token)}`;
}

/** Only a form on this dashboard may ask for the session: a post from another site is refused. */
export function sameOrigin(headers: Headers): boolean {
  return headers.get("sec-fetch-site") === "same-origin";
}
