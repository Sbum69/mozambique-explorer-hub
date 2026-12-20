import { useState } from "react";
import { router } from "expo-router";
import { File } from "expo-file-system";
import { printToFileAsync } from "expo-print";
import { View } from "react-native";
import { useApp } from "@/state/session";
import { confirm } from "@/components/confirm";
import { Btn, Box, Page, Picture, LinkRow, Txt, Row, Result, Choice } from "@/components/ui";
import { ShareItem, Favorite, DirectionsButtons } from "@/components/Catalogue";
import * as R from "@/lib/routes";
import { claimRouteGames } from "@/lib/games";
import { requestPreciseLocation, PROOF_STATUS_LABEL } from "@/lib/geo";
import { useAction, useData } from "@/hooks/data";
import { useDestinations, visit } from "@/hooks/catalogue";
import { upload, shareFile } from "@/services/media";
import { escapeHtml } from "@/utils/guards";
import { formatPrice } from "@/lib/price";
export function Itinerary({ id }: { id: string }) {
  const { uid, t, lang } = useApp();
  const { run, busy } = useAction();
  const q = useData("plan/" + id, () => R.fetchRouteById(id));
  const r = q.data;
  const progress = useData("progress/" + id, () => R.fetchRouteProgress(id, uid), !!uid && !!r);
  const p = progress.data;
  const d = useDestinations(!!r);
  const [gps, enable] = useState(false);
  if (!r)
    return (
      <Page>
        <Result q={q} empty />
      </Page>
    );
  const own = !!uid && r.ownerId === uid,
    visible = r.status === "active" && r.isPublic && r.reviewStatus === "approved";
  if (!own && !visible)
    return (
      <Page>
        <Txt>{t("Roteiro indisponível", "Unavailable route")}</Txt>
      </Page>
    );
  const title = R.routeTitle(r, lang);
  const pdf = async () => {
    const html =
      '<html><meta charset="utf-8"><body style="font:18px sans-serif;color:#0e4b3b;padding:32px"><p>Rovuma GO</p><h1>' +
      escapeHtml(title) +
      "</h1>" +
      r.days
        .map(
          (day) =>
            "<h2>" +
            escapeHtml(R.dayTitle(day, lang) ?? String(day.dayNumber)) +
            "</h2>" +
            day.stops
              .map(
                (s) =>
                  "<p>" +
                  escapeHtml(
                    R.stopTitle(s, lang) +
                      (s.pendingValidation ? t(" · A validar", " · Pending validation") : "") +
                      " " +
                      (s.notes ?? ""),
                  ) +
                  "</p>",
              )
              .join(""),
        )
        .join("") +
      "</body></html>";
    const { uri } = await printToFileAsync({ html });
    await shareFile(new File(uri), "application/pdf");
  };
  return (
    <Page
      refresh={async () => {
        await q.refetch();
        if (uid) await progress.refetch();
      }}
    >
      <Picture source={R.routeCover(r)} />
      <Txt kind="tag">
        {r.province?.name[lang]} · {r.code}
      </Txt>
      <Txt kind="hero">{title}</Txt>
      <Txt>{R.routeDescription(r, lang)}</Txt>
      {r.requiresValidation && (
        <Txt>
          {t(
            "Roteiro por validar. Confirma locais e dias.",
            "Unverified itinerary. Check places and days.",
          )}
        </Txt>
      )}
      {R.routePriceMzn(r) > 0 && (
        <Txt>
          {t("Atividades com preço conhecido", "Known activity costs")} ·{" "}
          {formatPrice(R.routePriceMzn(r), lang)}
        </Txt>
      )}
      <Row>
        <Favorite id={id} type="itinerary" />
        {visible && <ShareItem title={title} path={"/itinerary/" + id} />}
        <Btn disabled={busy} tone="plain" label="PDF" on={() => run(pdf)} />
      </Row>
      {own && (
        <Box>
          <Txt>{r.isPublic ? r.reviewStatus : t("Privado", "Private")}</Txt>
          {r.rejectionReason && <Txt>{r.rejectionReason}</Txt>}
          <Btn
            tone="plain"
            label={t("Editar", "Edit")}
            on={() => router.push({ pathname: "/editor", params: { id } })}
          />
          <Btn
            disabled={busy}
            label={
              r.isPublic
                ? t("Tornar privado", "Make private")
                : t("Propor publicação", "Submit for publication")
            }
            on={() =>
              confirm(
                title,
                t(
                  "Alterar a visibilidade? Um roteiro público inclui o nome do autor.",
                  "Change visibility? Public routes include the author name.",
                ),
                () => run(() => R.setRouteVisibility(id, !r.isPublic)),
                lang === "pt",
                false,
              )
            }
          />
          <Btn
            tone="danger"
            disabled={busy}
            label={t("Eliminar roteiro", "Delete route")}
            on={() =>
              confirm(
                title,
                t("Eliminar definitivamente?", "Permanently delete?"),
                () =>
                  run(async () => {
                    await R.deleteRoute(id);
                    router.replace("/plans");
                  }),
                lang === "pt",
              )
            }
          />
        </Box>
      )}
      {uid ? (
        <Result q={progress}>
          {!p ? (
            <Btn
              disabled={busy}
              label={t("Iniciar percurso", "Start route")}
              on={() => run(() => R.startRouteProgress(id, uid))}
            />
          ) : (
            <Box>
              <Txt kind="title">
                {p.completedStopIds.length} / {R.routeStopCount(r)}
              </Txt>
              {p.status === "in_progress" ? (
                <>
                  <Txt kind="note">
                    {t(
                      "Fotografa a paragem. Se autorizares, uma localização pontual permite verificar a distância. Sem GPS a prova pode precisar de revisão.",
                      "Photograph the stop. One optional location fix lets the server check distance. Without GPS a review may be needed.",
                    )}
                  </Txt>
                  <Choice
                    active={gps}
                    on={() => enable(!gps)}
                    label={gps ? t("GPS ligado", "GPS on") : t("Usar GPS", "Use GPS")}
                  />
                </>
              ) : (
                R.routeGivesPassport(r) && (
                  <Btn
                    disabled={busy}
                    label={t("Verificar passaporte", "Check passport")}
                    on={() =>
                      run(
                        () => claimRouteGames(p.id),
                        t("Passaporte verificado", "Passport checked"),
                      )
                    }
                  />
                )
              )}
              <Btn
                tone="danger"
                disabled={busy}
                label={t("Repor progresso", "Reset progress")}
                on={() =>
                  confirm(
                    title,
                    t(
                      "Isto remove o progresso e pode reverter pontos.",
                      "This removes progress and may reverse points.",
                    ),
                    () => run(() => R.resetRouteProgress(p.id)),
                    lang === "pt",
                  )
                }
              />
            </Box>
          )}
        </Result>
      ) : (
        <Btn label={t("Entrar para começar", "Sign in to start")} on={() => router.push("/me")} />
      )}
      {r.days.map((day) => (
        <Box key={day.id}>
          <Txt kind="title">{R.dayTitle(day, lang) ?? t("Dia ", "Day ") + day.dayNumber}</Txt>
          {day.description && <Txt>{day.description}</Txt>}
          {day.stops.map((s) => {
            const dest = d.data?.find((x) => x.id === s.refId);
            const linked =
              s.kind === "destination"
                ? dest?.slug
                : s.kind === "experience" || s.kind === "community"
                  ? s.refId
                  : null;
            const label = R.stopTitle(s, lang);
            return (
              <View key={s.id} style={{ gap: 10 }}>
                {linked ? (
                  <LinkRow
                    label={label}
                    on={() =>
                      visit(
                        s.kind === "destination"
                          ? "place"
                          : s.kind === "experience"
                            ? "experience"
                            : "community",
                        linked,
                      )
                    }
                  />
                ) : (
                  <Txt style={{ fontFamily: "ArchivoBold" }}>{label}</Txt>
                )}
                {s.notes && <Txt>{s.notes}</Txt>}
                {s.pendingValidation ? (
                  <Txt kind="note">{t("Local por validar", "Place awaiting validation")}</Txt>
                ) : (
                  <DirectionsButtons point={s.coords} />
                )}
                {p &&
                  s.kind !== "travel" &&
                  (p.completedStopIds.includes(s.id) ? (
                    <Txt kind="tag">
                      {PROOF_STATUS_LABEL[p.proofStatus[s.id]]?.[lang] ?? t("Recebida", "Received")}
                    </Txt>
                  ) : (
                    p.status === "in_progress" && (
                      <Btn
                        tone="plain"
                        disabled={busy}
                        label={t("Fotografar e enviar prova", "Take and send proof")}
                        on={() =>
                          run(async () => {
                            const path = await upload(uid, "route-proofs", true);
                            if (path)
                              await R.toggleStopCompleted(p.id, s.id, true, {
                                photoPath: path,
                                location: gps ? await requestPreciseLocation() : null,
                              });
                          })
                        }
                      />
                    )
                  ))}
              </View>
            );
          })}
        </Box>
      ))}
      {p?.status === "in_progress" && (
        <Btn
          disabled={
            busy || !R.routeStopCount(r) || p.completedStopIds.length !== R.routeStopCount(r)
          }
          label={t("Concluir roteiro", "Complete route")}
          on={() => run(() => R.finishRouteProgress(p.id), t("Concluído", "Completed"))}
        />
      )}
    </Page>
  );
}
