"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/animate-ui/components/buttons/button";
import { useT } from "@/components/t";
import { cn } from "@/lib/utils";

/** The top bar's refresh: asks the server for the open screen again, without a full page reload. */
export function RefreshButton() {
  const router = useRouter();
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="icon"
      className="shrink-0 rounded-full"
      disabled={pending}
      aria-label={pending ? t("Refreshing…") : t("Refresh")}
      title={t("Refresh")}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw className={cn(pending && "animate-spin")} />
    </Button>
  );
}
