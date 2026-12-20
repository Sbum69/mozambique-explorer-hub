import { useState } from "react";
import { View } from "react-native";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { confirm } from "@/components/confirm";
import { Page, Box, Btn, Row, Txt, Field, Result, LinkRow } from "@/components/ui";
import {
  fetchMyBookings,
  fetchBusinessBookings,
  cancelMyBooking,
  decideBooking,
  type Booking,
} from "@/lib/bookings";
import { bookingHasStarted } from "@/lib/business-dashboard";
import { formatDay } from "@/lib/maputo-date";
import { formatPrice } from "@/lib/price";
import { router } from "expo-router";
export function BookingCard({ b, owner }: { b: Booking; owner: boolean }) {
  const { lang, t } = useApp();
  const [reason, set] = useState("");
  const { busy, run } = useAction();
  const states = {
    pending: t("Pendente", "Pending"),
    confirmed: t("Confirmada", "Confirmed"),
    cancelled: t("Cancelada", "Cancelled"),
    rejected: t("Recusada", "Rejected"),
    no_show: t("Faltou", "No show"),
    completed: t("Concluída", "Completed"),
  };
  const options: Parameters<typeof decideBooking>[1][] =
    b.status === "pending"
      ? owner
        ? ["confirmed", "rejected"]
        : ["cancelled"]
      : owner && b.status === "confirmed"
        ? bookingHasStarted(b.date, b.time)
          ? ["completed", "no_show"]
          : ["cancelled"]
        : [];
  return (
    <Box>
      <Txt kind="tag">
        {states[b.status]} · {b.code}
      </Txt>
      <Txt kind="title">{b.experienceTitle[lang]}</Txt>
      <Txt>
        {formatDay(b.date, lang)} · {b.time} · {b.people} ×
      </Txt>
      <Txt>
        {formatPrice(b.totalMzn, lang)} · {b.location}
      </Txt>
      <Txt>
        {owner
          ? [b.customerName, b.customerPhone, b.customerEmail].filter(Boolean).join(" · ")
          : [b.host, b.hostPhone, b.hostEmail].filter(Boolean).join(" · ")}
      </Txt>
      {b.notes && <Txt>{b.notes}</Txt>}
      {b.decisionReason && <Txt kind="note">{b.decisionReason}</Txt>}
      {owner && options.length > 0 && (
        <Field
          value={reason}
          onChangeText={set}
          label={t("Motivo de recusa ou cancelamento", "Reason for rejecting or cancelling")}
        />
      )}
      <Row>
        {options.map((decision) => {
          const negative = ["rejected", "cancelled"].includes(decision);
          const label =
            decision === "cancelled" ? t("Cancelar reserva", "Cancel booking") : states[decision];
          return (
            <Btn
              key={decision}
              label={label}
              disabled={busy || (owner && negative && !reason.trim())}
              tone={negative ? "danger" : "primary"}
              on={() =>
                confirm(
                  label + "?",
                  b.code,
                  () =>
                    run(
                      () =>
                        owner
                          ? decideBooking(b.id, decision, negative ? reason : undefined)
                          : cancelMyBooking(b.id),
                      t("Atualizado", "Updated"),
                    ),
                  lang === "pt",
                  negative,
                )
              }
            />
          );
        })}
      </Row>
    </Box>
  );
}
export function History({ owner = false }: { owner?: boolean }) {
  const { uid, t } = useApp();
  const q = useData(
    owner ? "host-bookings" : "bookings",
    owner ? fetchBusinessBookings : fetchMyBookings,
    !!uid,
  );
  return (
    <Page
      title={owner ? t("Pedidos", "Requests") : t("Reservas", "Bookings")}
      refresh={uid ? q.refetch : undefined}
    >
      {uid ? (
        <Result q={q} empty={!q.data?.length}>
          {q.data?.map((b) => (
            <View key={b.id}>
              <BookingCard b={b} owner={owner} />
            </View>
          ))}
        </Result>
      ) : (
        <LinkRow label={t("Entrar", "Sign in")} on={() => router.push("/me")} />
      )}
    </Page>
  );
}
export default function Bookings() {
  return <History />;
}
