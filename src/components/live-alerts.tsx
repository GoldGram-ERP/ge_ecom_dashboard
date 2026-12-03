"use client";

import { Bell, Volume2, VolumeX } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/animate-ui/components/buttons/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/animate-ui/components/radix/dropdown-menu";
import { T, useT } from "@/components/t";
import { playChime, setSoundMuted, soundMuted, subscribeSound, unlockSound } from "@/lib/alert-sound";
import { formatStamp } from "@/lib/format";
import { type Alert, addAlert, alertOf, isOrderScreen, parseStaffEvent, showsOrder } from "@/lib/live-alerts";
import { toast } from "./toast";

/** Several events close together reload the screen once. */
const REFRESH_DEBOUNCE_MS = 1000;

/**
 * Live alerts for new orders and payment pictures, from `GET /api/admin/events` (server-sent
 * events): a toast with "Open order", the bell's list, and the open screen reloaded when it shows
 * that order. Mounted once by the shell, only for staff who can view orders.
 */
export function LiveAlerts() {
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unread, setUnread] = useState(0);
  // Read inside the stream's handlers, which are set up once.
  const path = useRef(pathname);
  useEffect(() => {
    path.current = pathname;
  }, [pathname]);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // This browser's choice; the server render (no storage) shows the sound as on.
  const muted = useSyncExternalStore(subscribeSound, soundMuted, () => false);

  // Browsers allow sound only after the person clicked or typed once on the page.
  useEffect(() => {
    const unlock = () => {
      unlockSound();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  function toggleSound() {
    const next = !muted;
    setSoundMuted(next);
    // Turning it on plays a sample, so staff hear what the alert sounds like.
    if (!next) {
      unlockSound();
      playChime("order_placed");
    }
  }

  useEffect(() => {
    const refreshSoon = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => router.refresh(), REFRESH_DEBOUNCE_MS);
    };
    const source = new EventSource("/api/admin/events");
    let connectedBefore = false;

    // After a dropped connection, what happened meanwhile is not resent: reload the order screens once.
    source.addEventListener("hello", () => {
      if (connectedBefore && isOrderScreen(path.current)) refreshSoon();
      connectedBefore = true;
    });

    const onEvent = (message: MessageEvent<string>) => {
      const event = parseStaffEvent(message.type, message.data);
      if (!event) return;
      const alert = alertOf(event);
      setAlerts((list) => addAlert(list, alert));
      setUnread((n) => n + 1);
      toast(alert.title, { label: "Open order", onClick: () => router.push(alert.href) });
      playChime(event.type);
      if (showsOrder(path.current, event.orderId)) refreshSoon();
    };
    source.addEventListener("order_placed", onEvent);
    source.addEventListener("proof_uploaded", onEvent);

    return () => {
      source.close();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [router]);

  return (
    <DropdownMenu onOpenChange={(open) => open && setUnread(0)}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative shrink-0 rounded-full"
          aria-label={unread ? `${t("Alerts")} (${unread})` : t("Alerts")}
          title={t("Alerts")}
        >
          <Bell />
          {unread ? (
            <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-semibold leading-5 text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel className="flex items-center gap-2">
          <span className="me-auto"><T>Alerts</T></span>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-full font-normal text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={muted ? t("Turn alert sound on") : t("Mute alert sound")}
            aria-pressed={muted}
            title={muted ? t("Turn alert sound on") : t("Mute alert sound")}
            onClick={toggleSound}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
          {alerts.length ? (
            <button type="button" className="text-xs font-normal text-muted-foreground hover:text-foreground" onClick={() => setAlerts([])}>
              <T>Clear</T>
            </button>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {alerts.length ? (
          alerts.map((alert) => (
            <DropdownMenuItem key={alert.key} className="grid gap-0.5" onSelect={() => router.push(alert.href)}>
              <span className="font-medium"><T>{alert.title}</T></span>
              <span className="text-xs text-muted-foreground">
                <span dir="ltr">{alert.detail}</span> · <T>{formatStamp(alert.at)}</T>
              </span>
            </DropdownMenuItem>
          ))
        ) : (
          <p className="px-2 py-4 text-center text-sm text-muted-foreground">
            <T>New orders and payment photos show here while the dashboard is open.</T>
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
