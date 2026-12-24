"use client";

import { useCallback, useEffect, useState } from "react";
import { lireNotifications, marquerLues, type Notification } from "@/domaines/notifications";
import { createClient } from "@/lib/supabase/client";

/** Les notifications du compte connecté, relues chaque minute quand la page est visible. */
export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  useEffect(() => {
    let monte = true;
    const client = createClient();
    const relire = async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await client.auth.getSession();
      const lues = data.session ? await lireNotifications(client) : [];
      if (monte) setNotifications(lues);
    };
    const sansBruit = () => void relire().catch(() => undefined);
    sansBruit();
    const minuterie = setInterval(sansBruit, 60000);
    return () => {
      monte = false;
      clearInterval(minuterie);
    };
  }, []);
  const lire = useCallback((id: string) => {
    setNotifications((l) => l.map((n) => (n.id === id ? { ...n, lue_le: n.lue_le ?? new Date().toISOString() } : n)));
    void marquerLues(createClient(), [id]).catch(() => undefined);
  }, []);
  return { notifications, nonLues: notifications.filter((n) => !n.lue_le).length, lire };
}
