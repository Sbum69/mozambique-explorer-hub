import { useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { usePreventScreenCapture } from "expo-screen-capture";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { confirm } from "@/components/confirm";
import { Page, Box, Field, Btn, Row, Choice, LinkRow, Picture, Txt, Result } from "@/components/ui";
import { supabase as db } from "@/integrations/supabase/client";
import { check } from "@/services/account";
import { fetchBusinessBookings } from "@/lib/bookings";
import {
  fetchOwnerRewards,
  validateVoucher,
  voucherResultText,
  setRewardActive,
  rewardSchema,
  saveReward,
} from "@/lib/rewards";
import { fetchOwnBusiness } from "@/lib/businesses";
import { fetchOwnExperiences } from "@/lib/experiences";
import {
  fetchCommunityFeed,
  fetchCommunityReports,
  resolveCommunityReport,
  setCommunityPostStatus,
} from "@/lib/community";
import { decideCommunityExperience, fetchCommunityExperiences } from "@/lib/community-experiences";
import { fetchAllRoutesAdmin, decideRoute } from "@/lib/routes";
import { fetchAllFeedback } from "@/lib/feedback";
import {
  fetchAdminBookings,
  adminCancelBooking,
  fetchAdminExperiences,
  setExperienceActive,
} from "@/lib/admin";
import { bookingMetrics } from "@/lib/business-dashboard";
import { BookingCard } from "./bookings";
export default function Manage() {
  usePreventScreenCapture();
  const { account, t } = useApp();
  if (account?.role === "admin" && account.mfa) return <Admin />;
  if (account?.role === "business") return <Host />;
  return (
    <Page>
      <LinkRow label={t("Conta", "Account")} on={() => router.push("/me")} />
    </Page>
  );
}
function Host() {
  const { uid, t, lang } = useApp();
  const q = useData("business", fetchOwnBusiness),
    b = useData("host-bookings", fetchBusinessBookings),
    a = useData("own-activities", fetchOwnExperiences),
    r = useData("offers", () => fetchOwnerRewards(uid));
  const [code, type] = useState(""),
    [title, name] = useState(""),
    [cost, price] = useState(""),
    [filter, set] = useState("pending");
  const { run, busy } = useAction();
  const metrics = bookingMetrics(b.data ?? []);
  const offer = rewardSchema.safeParse({
    businessId: q.data?.id,
    titlePt: title,
    titleEn: "",
    descriptionPt: "",
    descriptionEn: "",
    stock: null,
    validUntil: null,
    active: false,
    costPoints: Number(cost),
  });
  return (
    <Page
      title={t("Negócio", "Business")}
      refresh={() => Promise.all([q.refetch(), b.refetch(), a.refetch(), r.refetch()])}
    >
      <Result q={q} empty={!q.data}>
        <Box>
          <Txt kind="title">{q.data?.name}</Txt>
          <Txt>
            {q.data?.status} · {q.data?.location}
          </Txt>
          {q.data?.rejectionReason && <Txt>{q.data.rejectionReason}</Txt>}
        </Box>
      </Result>
      <Result q={b}>
        <Txt kind="title">
          {metrics.upcoming} {t("próximas reservas", "upcoming bookings")}
        </Txt>
        <Row>
          {["pending", "confirmed", "all"].map((k, i) => (
            <Choice
              key={k}
              label={
                [t("Pendentes", "Pending"), t("Confirmadas", "Confirmed"), t("Todas", "All")][i]
              }
              active={k === filter}
              on={() => set(k)}
            />
          ))}
        </Row>
        {b.data
          ?.filter((x) => filter === "all" || x.status === filter)
          .map((x) => (
            <BookingCard key={x.id} b={x} owner />
          ))}
      </Result>
      <Txt kind="title">{t("Atividades", "Activities")}</Txt>
      <Result q={a} empty={!a.data?.length}>
        {a.data?.map((x) => (
          <Txt key={x.id}>
            {x.title[lang]} · {x.priceMzn} MZN
          </Txt>
        ))}
      </Result>
      <Box>
        <Field
          label={t("Código do vale", "Voucher code")}
          value={code}
          onChangeText={type}
          maxLength={120}
        />
        <Btn
          disabled={busy || !code.trim()}
          label={t("Validar vale", "Validate voucher")}
          on={() =>
            confirm(
              code,
              t("Um vale válido será marcado como usado.", "Valid vouchers will be marked used."),
              () =>
                run(async () => {
                  const v = await validateVoucher(code.trim());
                  Alert.alert(v.title_pt, voucherResultText(v, lang).text);
                  type("");
                }),
              lang === "pt",
            )
          }
        />
      </Box>
      <Result q={r}>
        {r.data?.rewards.map((x) => (
          <Box key={x.id}>
            <Txt>
              {x.titlePt} · {x.costPoints}
            </Txt>
            <Btn
              disabled={busy}
              label={x.active ? t("Desativar", "Deactivate") : t("Ativar", "Activate")}
              on={() =>
                confirm(
                  x.titlePt,
                  t("Alterar disponibilidade?", "Change availability?"),
                  () => run(() => setRewardActive(x.id, !x.active)),
                  lang === "pt",
                )
              }
            />
          </Box>
        ))}
      </Result>
      {q.data?.status === "approved" && (
        <Box>
          <Field
            label={t("Novo prémio · PT", "New reward · PT")}
            value={title}
            onChangeText={name}
          />
          <Field
            label={t("Pontos", "Points")}
            keyboardType="number-pad"
            value={cost}
            onChangeText={price}
          />
          <Btn
            disabled={!offer.success || busy}
            label={t("Criar inativo, sem limite de stock", "Create inactive, unlimited stock")}
            on={() =>
              run(async () => {
                if (!offer.success) throw Error();
                await saveReward(offer.data);
                name("");
                price("");
              })
            }
          />
        </Box>
      )}
      <Txt kind="note">
        {t(
          "Edição do perfil e horários disponível no site com a tua conta.",
          "Profile and schedule editing is available on the website with your account.",
        )}
      </Txt>
    </Page>
  );
}
function Review({
  title,
  body,
  decide,
  positive,
  negative,
}: {
  title: string;
  body: string;
  decide: (yes: boolean, reason: string) => Promise<unknown>;
  positive?: string;
  negative?: string;
}) {
  const { t, lang } = useApp();
  const [reason, set] = useState("");
  const { run, busy } = useAction();
  function act(yes: boolean) {
    const label = yes
      ? (positive ?? t("Aprovar", "Approve"))
      : (negative ?? t("Recusar", "Reject"));
    return (
      <Btn
        key={label}
        tone={yes ? "primary" : "danger"}
        label={label}
        disabled={busy || (!yes && reason.trim().length < 3)}
        on={() =>
          confirm(
            label + "?",
            title,
            () => run(() => decide(yes, reason.trim()), t("Atualizado", "Updated")),
            lang === "pt",
            !yes,
          )
        }
      />
    );
  }
  return (
    <Box>
      <Txt kind="title">{title}</Txt>
      <Txt>{body}</Txt>
      {negative !== "" && (
        <Field
          value={reason}
          onChangeText={set}
          label={t("Motivo para recusar ou cancelar", "Reason for rejecting or cancelling")}
        />
      )}
      <Row>
        {positive !== "" && act(true)}
        {negative !== "" && act(false)}
      </Row>
    </Box>
  );
}
function Admin() {
  const { t, lang } = useApp();
  const [tab, pick] = useState(0),
    [search, type] = useState("");
  const { run, busy } = useAction();
  const biz = useData(
    "applications",
    async () => {
      const res = await db
        .from("businesses")
        .select("id,name,category,province,description,created_at")
        .eq("status", "pending")
        .order("created_at");
      check(res);
      return res.data!;
    },
    tab === 0,
  );
  const routes = useData("review-routes", fetchAllRoutesAdmin, tab === 1);
  const free = useData(
    "review-free",
    () => fetchCommunityExperiences({ status: "pending", includeInactive: true }),
    tab === 2,
  );
  const posts = useData("review-posts", () => fetchCommunityFeed({ status: "pending" }), tab === 3);
  const reports = useData("reports", () => fetchCommunityReports("pending"), tab === 4);
  const bookings = useData("admin-bookings", fetchAdminBookings, tab === 5);
  const feedback = useData("feedback", fetchAllFeedback, tab === 6);
  const activities = useData("admin-activities", fetchAdminExperiences, tab === 7);
  const active = [biz, routes, free, posts, reports, bookings, feedback, activities][tab];
  const match = (s: string) => s.toLowerCase().includes(search.trim().toLowerCase());
  return (
    <Page title={t("Moderação", "Moderation")} refresh={active.refetch}>
      <Row>
        {[
          t("Negócios", "Businesses"),
          t("Roteiros", "Routes"),
          t("Grátis", "Free activities"),
          t("Publicações", "Posts"),
          t("Denúncias", "Reports"),
          t("Reservas", "Bookings"),
          "Feedback",
          t("Atividades", "Activities"),
        ].map((x, i) => (
          <Choice
            key={i}
            active={i === tab}
            label={x}
            on={() => {
              pick(i);
              type("");
            }}
          />
        ))}
      </Row>
      <Field label={t("Pesquisa", "Search")} value={search} onChangeText={type} />
      <Result q={active} empty={!active.data?.length}>
        {tab === 0 &&
          biz.data
            ?.filter((x) => match(x.name))
            .map((x) => (
              <Review
                key={x.id}
                title={x.name}
                body={[x.category, x.province, x.description].join(" · ")}
                decide={async (y, why) =>
                  check(
                    await db.rpc("admin_decide_business", {
                      _business_id: x.id,
                      _decision: y ? "approved" : "rejected",
                      _reason: y ? undefined : why,
                    }),
                  )
                }
              />
            ))}
        {tab === 1 &&
          routes.data
            ?.filter((x) => x.isPublic && x.reviewStatus === "pending" && match(x.title))
            .map((x) => (
              <Review
                key={x.id}
                title={x.title}
                body={[x.description, ...x.days.flatMap((d) => d.stops.map((s) => s.title))].join(
                  "\n",
                )}
                decide={(y, why) => decideRoute(x.id, y ? "approved" : "rejected", why)}
              />
            ))}
        {tab === 2 &&
          free.data
            ?.filter((x) => match(x.title[lang]))
            .map((x) => (
              <Box key={x.id}>
                <Picture source={x.imagePath ? x.imageUrl : null} />
                <Review
                  title={x.title[lang]}
                  body={x.location + " · " + x.description[lang]}
                  decide={(y, why) =>
                    decideCommunityExperience(x.id, y ? "approved" : "rejected", why)
                  }
                />
              </Box>
            ))}
        {tab === 3 &&
          posts.data
            ?.filter((x) => match(x.title))
            .map((x) => (
              <Review
                key={x.id}
                title={x.title}
                body={x.content}
                decide={(y) => setCommunityPostStatus(x.id, y ? "published" : "rejected")}
              />
            ))}
        {tab === 4 &&
          reports.data
            ?.filter((x) => match(x.postTitle ?? x.reason))
            .map((x) => (
              <Box key={x.id}>
                <Txt kind="title">{x.postTitle}</Txt>
                <Txt>
                  {x.reason} · {x.description}
                </Txt>
                <Btn
                  disabled={busy}
                  label={t("Ocultar publicação", "Hide post")}
                  on={() =>
                    confirm(
                      x.postTitle ?? "",
                      x.reason,
                      () =>
                        run(async () => {
                          await setCommunityPostStatus(x.postId, "hidden");
                          await resolveCommunityReport(x.id, "action_taken");
                        }),
                      lang === "pt",
                    )
                  }
                />
                <Btn
                  disabled={busy}
                  tone="plain"
                  label={t("Arquivar denúncia", "Dismiss report")}
                  on={() =>
                    confirm(
                      x.postTitle ?? "",
                      x.reason,
                      () => run(() => resolveCommunityReport(x.id, "dismissed")),
                      lang === "pt",
                    )
                  }
                />
              </Box>
            ))}
        {tab === 5 &&
          bookings.data
            ?.filter(
              (x) =>
                ["pending", "confirmed"].includes(x.status) && match(x.code + x.experienceTitle),
            )
            .map((x) => (
              <Review
                key={x.id}
                title={x.experienceTitle}
                body={x.code + " · " + x.date + " · " + x.businessName}
                positive=""
                negative={t("Cancelar reserva", "Cancel booking")}
                decide={(_, why) => adminCancelBooking(x.id, why)}
              />
            ))}
        {tab === 6 &&
          feedback.data
            ?.filter((x) => match(x.comment))
            .map((x) => (
              <Box key={x.id}>
                <Txt>
                  {x.rating}/5 · {x.comment}
                </Txt>
              </Box>
            ))}
        {tab === 7 &&
          activities.data
            ?.filter((x) => match(x.titlePt))
            .map((x) => (
              <Review
                key={x.id}
                title={x.titlePt}
                body={x.businessName}
                positive={x.active ? t("Desativar", "Deactivate") : t("Ativar", "Activate")}
                negative=""
                decide={() => setExperienceActive(x.id, !x.active)}
              />
            ))}
      </Result>
    </Page>
  );
}
