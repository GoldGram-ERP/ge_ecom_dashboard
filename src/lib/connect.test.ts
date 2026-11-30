import { describe, expect, it } from "vitest";
import { callbackUrl, connectPath, connectRequest, sameOrigin } from "./connect";

const STATE = "abcdefghijklmnop_-12";

describe("connect the MCP", () => {
  it("accepts a loopback port and a one-time state", () => {
    expect(connectRequest("51234", STATE)).toEqual({ port: 51234, state: STATE });
  });

  it("refuses anything that could send the session elsewhere or is malformed", () => {
    for (const port of ["80", "0", "65536", "99999", "5123a", "", "1234.5", "evil.com:80", undefined, ["51234"]])
      expect(connectRequest(port, STATE), String(port)).toBeNull();
    for (const state of ["short", "a".repeat(129), "abcdefghijklmnop&token=x", "abcdefghijklmnop#", undefined])
      expect(connectRequest("51234", state), String(state)).toBeNull();
  });

  it("sends the token only to 127.0.0.1, in the fragment", () => {
    const url = new URL(callbackUrl(51234, STATE, "a.b+c/="));
    expect(url.origin).toBe("http://127.0.0.1:51234");
    expect(url.pathname).toBe("/callback");
    expect(url.search).toBe("");
    expect(new URLSearchParams(url.hash.slice(1)).get("token")).toBe("a.b+c/=");
  });

  it("sign-in sends the staff member back to the same /connect, on this dashboard", () => {
    expect(connectPath({ port: 51234, state: STATE })).toBe(`/connect?port=51234&state=${STATE}`);
  });

  it("only a same-origin form may ask", () => {
    expect(sameOrigin(new Headers({ "sec-fetch-site": "same-origin" }))).toBe(true);
    for (const site of ["cross-site", "same-site", "none"]) expect(sameOrigin(new Headers({ "sec-fetch-site": site }))).toBe(false);
    expect(sameOrigin(new Headers())).toBe(false);
  });
});
