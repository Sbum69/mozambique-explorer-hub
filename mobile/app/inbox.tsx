import { useState } from "react";
import { router } from "expo-router";
import { useApp } from "@/state/session";
import { useAction, useData } from "@/hooks/data";
import { Page, Box, Txt, Btn, Result, LinkRow } from "@/components/ui";
import {
  fetchMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  formatNotificationDate,
} from "@/lib/notifications";
import { intent } from "@/navigation/intent";
export default function Inbox() {
  const { t, lang, uid } = useApp();
  const [limit, set] = useState(50);
  const q = useData("inbox/" + limit, () => fetchMyNotifications(uid, limit), !!uid, 60000);
  const { run, busy } = useAction();
  return (
    <Page title={t("Notificações", "Inbox")} refresh={uid ? q.refetch : undefined}>
      {!uid ? (
        <LinkRow label={t("Entrar", "Sign in")} on={() => router.push("/me")} />
      ) : (
        <Result q={q} empty={!q.data?.length}>
          <Btn
            disabled={busy}
            label={t("Marcar todas como lidas", "Mark all read")}
            on={() => run(() => markAllNotificationsRead(uid))}
          />
          {q.data?.map((n) => (
            <Box key={n.id}>
              <Txt kind="tag">{formatNotificationDate(n.createdAt, lang)}</Txt>
              <Txt kind="title">{n.title[lang]}</Txt>
              <Txt>{n.body[lang]}</Txt>
              {!n.read && (
                <Btn
                  disabled={busy}
                  label={t("Marcar como lida", "Mark read")}
                  on={() => run(() => markNotificationRead(n.id))}
                />
              )}
              {n.link && intent(n.link) !== "/" && (
                <LinkRow
                  label={t("Abrir", "Open")}
                  on={() => router.push(intent(n.link!) as "/bookings")}
                />
              )}
            </Box>
          ))}
          {q.data?.length === limit && limit < 1000 && (
            <Btn label={t("Mais", "More")} on={() => set(limit + 50)} />
          )}
        </Result>
      )}
    </Page>
  );
}
