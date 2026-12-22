"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export type LiveConfig = { url: string; key: string } | null;

// Reloads the page's data when something changes.
// With a channel (client's space): listens to its own channel, which carries no data.
// Without (Tycoon): listens to the tables as the signed-in user.
export function Live({ config, channelName }: { config: LiveConfig; channelName?: string }) {
  const router = useRouter();
  const url = config?.url;
  const key = config?.key;

  useEffect(() => {
    if (!url || !key) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 150);
    };
    const supabase = createBrowserClient(url, key);
    const channel = supabase.channel(channelName ? `space:${channelName}` : "tycoon");
    if (channelName) {
      channel.on("broadcast", { event: "changed" }, reload);
    } else {
      for (const table of ["tasks", "content_items"]) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, reload);
      }
    }
    let first = true;
    const join = async () => {
      if (!channelName) await supabase.realtime.setAuth();
      if (stopped) return;
      channel.subscribe((status) => {
        // After a lost connection, catch up on what was missed
        if (status === "SUBSCRIBED" && !first) reload();
        if (status === "SUBSCRIBED") first = false;
      });
    };
    join();

    // Safety net: when the phone comes back to the page, and every minute while it is open
    const seen = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", seen);
    const poll = setInterval(seen, 60_000);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", seen);
      supabase.removeChannel(channel);
    };
  }, [url, key, channelName, router]);

  return null;
}
