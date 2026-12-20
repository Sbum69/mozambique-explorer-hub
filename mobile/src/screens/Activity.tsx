import { useState } from "react";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { useCatalogue, useExperiences, type Kind, visit } from "@/hooks/catalogue";
import { confirm } from "@/components/confirm";
import { Btn, Box, Field, Choice, Page, Row, Txt, LinkRow, Picture, Result } from "@/components/ui";
import { DirectionsButtons, Favorite, ShareItem } from "@/components/Catalogue";
import { addVisit, removeVisit, fetchMyVisits } from "@/lib/visits";
import { fetchAvailability, type Experience } from "@/lib/experiences";
import { createBooking, type Booking } from "@/lib/bookings";
import { formatDay, maputoToday } from "@/lib/maputo-date";
import { nextDay, validBooking } from "@/utils/guards";
import { formatPrice } from "@/lib/price";
export function Activity({ kind, id }: { kind: Kind; id: string }) {
  const { uid, t, lang } = useApp();
  const { items, q } = useCatalogue(kind);
  const item = items.find((r) => r.id === id);
  const a = useExperiences(kind !== "community");
  const e = a.data?.find((x) => x.id === id);
  const visits = useData("visits", () => fetchMyVisits(uid), !!uid && kind === "place");
  const { run, busy } = useAction();
  const place =
    kind === "place"
      ? "slug" in (q.data?.[0] ?? {})
        ? q.data?.find((x) => "slug" in x && x.slug === id)
        : null
      : null;
  const seen = place && visits.data?.has(place.id);
  const related = a.data?.filter((x) =>
    kind === "place" ? x.destinationId === id : kind === "business" && x.businessId === id,
  );
  return (
    <Page refresh={q.refetch}>
      <Result q={q} empty={!item}>
        {item && (
          <>
            <Picture source={item.image} height={250} />
            <Txt kind="tag">{item.subtitle}</Txt>
            <Txt kind="hero">{item.title}</Txt>
            <Txt>{item.description}</Txt>
            <Row>
              {(kind === "place" || kind === "experience") && <Favorite id={id} type={kind} />}
              {kind !== "place" && (
                <ShareItem
                  title={item.title}
                  path={
                    kind === "community"
                      ? "/community-experiences?open=" + id
                      : "/" + kind + "/" + id
                  }
                />
              )}
            </Row>
            <DirectionsButtons point={item.coords} />
            {place &&
              "highlights" in place &&
              place.highlights.map((h, i) => <Txt key={i}>• {h[lang]}</Txt>)}
            {place && !!uid && (
              <Btn
                label={
                  seen
                    ? t("Remover visita", "Undo visit")
                    : t("Marcar como visitado", "Mark visited")
                }
                disabled={busy || !visits.data}
                on={() => run(() => (seen ? removeVisit : addVisit)(uid, place.id))}
              />
            )}
            {kind === "experience" && e && (
              <>
                <Txt>
                  {e.location} · {e.durationHours} h
                </Txt>
                <LinkRow
                  label={e.host || t("Negócio", "Host")}
                  on={() => visit("business", e.businessId)}
                />
                {Number.isFinite(e.priceMzn) &&
                  e.priceMzn >= 0 &&
                  (uid ? (
                    <Reserve activity={e} />
                  ) : (
                    <Btn
                      label={t("Entrar para reservar", "Sign in to book")}
                      on={() => router.push("/me")}
                    />
                  ))}
              </>
            )}
            {related?.map((x) => (
              <LinkRow
                key={x.id}
                label={x.title[lang]}
                note={formatPrice(x.priceMzn, lang)}
                on={() => visit("experience", x.id)}
              />
            ))}
          </>
        )}
      </Result>
    </Page>
  );
}
function Reserve({ activity: e }: { activity: Experience }) {
  const { t, account, lang } = useApp();
  const today = maputoToday();
  const [week, move] = useState(0),
    [day, choose] = useState(today),
    [time, slot] = useState(""),
    [count, size] = useState("1"),
    [name, who] = useState(account?.profile.display_name ?? ""),
    [phone, contact] = useState(account?.profile.phone ?? ""),
    [notes, note] = useState(""),
    [receipt, set] = useState<Booking>(),
    [sent, mark] = useState(false);
  const q = useData("slots/" + e.id + "/" + day, () => fetchAvailability(e.id, day));
  const { run, busy } = useAction();
  const slots =
    q.data?.filter((s) => s.available && s.date === day && s.remainingCapacity > 0) ?? [];
  const current = slots.find((s) => s.startTime === time);
  const valid =
    current && validBooking(name, phone, count, current.remainingCapacity) && day >= today;
  const total = formatPrice(e.priceMzn * (Number(count) || 0), lang);
  function submit() {
    if (!valid || sent) return;
    confirm(
      t("Pedir reserva?", "Request booking?"),
      [
        e.title[lang],
        day,
        time,
        count + " × " + formatPrice(e.priceMzn, lang),
        total,
        t(
          "O negócio recebe os teus dados. Não há cobrança na app.",
          "The host receives your details. No charge in the app.",
        ),
      ].join("\n"),
      () =>
        run(
          async () => {
            mark(true);
            set(
              await createBooking({
                experienceId: e.id,
                date: day,
                time,
                people: Number(count),
                customerName: name.trim(),
                customerPhone: phone.trim(),
                customerEmail: account?.mail,
                notes: notes.trim() || undefined,
              }),
            );
          },
          undefined,
          t(
            "Consulta as reservas antes de repetir o pedido.",
            "Check booking history before submitting again.",
          ),
        ),
      lang === "pt",
      false,
    );
  }
  if (sent)
    return (
      <Box>
        <Txt kind="title">
          {receipt
            ? t("Pedido enviado", "Request sent") + " · " + receipt.code
            : t("Verifica o estado nas reservas.", "Check your booking history.")}
        </Txt>
        <LinkRow label={t("Reservas", "Bookings")} on={() => router.push("/bookings")} />
      </Box>
    );
  return (
    <Box>
      <Txt kind="title">{t("Disponibilidade", "Availability")}</Txt>
      <Txt kind="note">{t("Hora de Moçambique", "Mozambique time")}</Txt>
      <Row>
        {[-7, 7].map((n) => (
          <Btn
            key={n}
            tone="plain"
            disabled={week + n < 0 || week + n > 364}
            on={() => {
              move(week + n);
              choose(nextDay(today, week + n));
              slot("");
            }}
            label={n < 0 ? t("Anterior", "Earlier") : t("Seguinte", "Later")}
          />
        ))}
      </Row>
      <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
        {Array.from({ length: 7 }, (_, i) => nextDay(today, week + i)).map((d) => (
          <Choice
            key={d}
            label={formatDay(d, lang)}
            active={day === d}
            on={() => {
              choose(d);
              slot("");
            }}
          />
        ))}
      </ScrollView>
      <Result q={q} empty={!slots.length}>
        <Row>
          {slots.map((s) => (
            <Choice
              key={s.startTime}
              active={time === s.startTime}
              label={s.startTime + " · " + s.remainingCapacity + t(" lugares", " seats")}
              on={() => slot(s.startTime)}
            />
          ))}
        </Row>
      </Result>
      {current && (
        <View style={{ gap: 12 }}>
          <Field
            label={t("Pessoas", "Guests")}
            value={count}
            keyboardType="number-pad"
            maxLength={3}
            onChangeText={size}
          />
          <Field label={t("Nome", "Name")} value={name} onChangeText={who} maxLength={100} />
          <Field
            label={t("Telefone", "Phone")}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={contact}
            maxLength={24}
          />
          <Field
            label={t("Notas opcionais", "Optional notes")}
            value={notes}
            onChangeText={note}
            multiline
            maxLength={500}
          />
          <Txt>{account?.mail}</Txt>
          <LinkRow
            label={t("Preços e reembolsos", "Pricing and refunds")}
            path="/precos-e-reembolsos"
          />
          <Btn
            label={t("Pedir reserva · ", "Request booking · ") + total}
            disabled={!valid || busy}
            on={submit}
          />
        </View>
      )}
    </Box>
  );
}
