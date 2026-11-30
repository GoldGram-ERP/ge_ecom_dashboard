import Link from "next/link";
import { redirect } from "next/navigation";
import { T } from "@/components/t";
import { Button } from "@/components/animate-ui/components/buttons/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { hasAdminSession, serverGet } from "@/lib/api-server";
import { connectPath, connectRequest } from "@/lib/connect";
import { firstParam } from "@/lib/query";
import type { AdminUser } from "@/lib/types";

// One tap to let the GoldGram admin MCP on this computer work as the signed-in staff member.
// It gets the same rights as their role, for as long as this sign-in lasts (7 days).
// Not signed in: the sign-in page brings them back here afterwards.
export default async function ConnectPage(props: PageProps<"/connect">) {
  const raw = await props.searchParams;
  const ask = connectRequest(firstParam(raw.port), firstParam(raw.state));
  if (!(await hasAdminSession())) redirect(ask ? `/login${connectPath(ask).slice("/connect".length)}` : "/login");
  const { user } = await serverGet<{ user: AdminUser }>("/admin/auth/me");

  return (
    <div className="grid min-h-svh place-items-center bg-linear-to-br from-primary to-navy-deep p-4">
      <main className="w-full max-w-md">
        <Card className="shadow-2xl">
          <CardHeader>
            <h1 className="font-heading text-xl font-medium"><T>Connect the GoldGram MCP</T></h1>
            <CardDescription>
              {ask ? (
                <T>Claude on this computer asks to work in this dashboard as you. It gets the same rights as your role, for 7 days. Change your password to cut it off.</T>
              ) : (
                <T>This link is not valid. Start the connection again from Claude.</T>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p dir="auto" className="text-sm">
              {user.name || user.email} · {user.role}
            </p>
            {ask ? (
              <form method="post" action="/connect/approve" className="flex gap-2">
                <input type="hidden" name="port" value={ask.port} />
                <input type="hidden" name="state" value={ask.state} />
                <Button type="submit" variant="gold"><T>Allow</T></Button>
                <Button type="button" variant="outline" asChild>
                  <Link href="/"><T>Cancel</T></Link>
                </Button>
              </form>
            ) : (
              <Button variant="outline" asChild className="w-fit">
                <Link href="/"><T>Cancel</T></Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
