import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import {
  Calendar as CalendarIcon,
  ArrowLeft,
  LogOut,
  Check,
  X,
  Store,
  Ban,
  Flag,
  RefreshCw,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { BusinessManagement } from "@/components/BusinessManagement";
import { bookingReasonText, decideBooking, type Booking, type BookingStatus } from "@/lib/bookings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getOwnerBookings } from "@/lib/dashboard.functions";
import { bookingMetrics, bookingHasStarted } from "@/lib/business-dashboard";
import { BusinessRewards } from "@/components/BusinessRewards";
import { parseRewardParam } from "@/lib/reward-offer";
import { requireRole } from "@/lib/auth";
import { useGuide } from "@/hooks/useGuide";
import { GUIDE_STEPS } from "@/lib/guide";

// Loaded only when the guide opens.
const OnboardingGuide = lazy(() => import("@/components/OnboardingGuide"));

export const Route = createFileRoute("/business-dashboard")({
  ssr: false,
  validateSearch: (
    search: Record<string, unknown>,
  ): { status: BookingStatus | "all"; reward?: "new" } => {
    const status = STATUS_FILTERS.includes(search.status as BookingStatus | "all")
      ? (search.status as BookingStatus | "all")
      : ("all" as const);
    // ?reward=new opens the "New reward" form (link from the optional reward step).
    const reward = parseRewardParam(search.reward);
    return reward ? { status, reward } : { status };
  },
  beforeLoad: () => requireRole(["business_small", "business_large"]),
  head: () => ({
    meta: [
      { title: "Painel do Negócio — Rovuma GO" },
      {
        name: "description",
        content: "Gere reservas, perfil e desempenho do teu negócio turístico em Moçambique.",
      },
      { property: "og:title", content: "Painel do Negócio — Rovuma GO" },
      {
        property: "og:description",
        content: "Gere reservas, perfil e desempenho do teu negócio turístico em Moçambique.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BusinessDashboardPage,
});

const STATUS_FILTERS: (BookingStatus | "all")[] = [
  "all",
  "pending",
  "confirmed",
  "completed",
  "no_show",
  "rejected",
  "cancelled",
];

function decisionError(message: string, pt: boolean): string {
  const m = message.toLowerCase();
  if (m.includes("reason_required")) return pt ? "Indica um motivo." : "Please provide a reason.";
  if (m.includes("already_decided") || m.includes("final state"))
    return pt ? "Esta reserva já foi processada." : "This booking was already processed.";
  if (m.includes("invalid_transition") || m.includes("only the business"))
    return pt
      ? "Esta ação não é permitida para esta reserva."
      : "This action is not allowed for this booking.";
  if (m.includes("booking_not_yet_completed"))
    return pt
      ? "Só podes concluir após a data e hora da reserva."
      : "You can only complete after the booking date and time.";
  if (m.includes("booking_not_yet_started"))
    return pt
      ? "Só podes marcar a não comparência após a data e hora da reserva."
      : "You can only mark a no-show after the booking date and time.";
  if (m.includes("forbidden"))
    return pt
      ? "Esta reserva não pertence ao teu negócio."
      : "This booking does not belong to your business.";
  return pt ? "Não foi possível atualizar a reserva." : "Could not update the booking.";
}

// Booking status chip (Expedição): pending outline in attention, confirmed filled primary,
// rejected in destructive, the rest neutral. Always with text.
function statusChipClass(status: BookingStatus): string {
  if (status === "pending") return "border-attention text-attention bg-transparent";
  if (status === "confirmed") return "border-transparent bg-primary text-primary-foreground";
  if (status === "rejected") return "border-destructive text-destructive bg-transparent";
  return "border-border text-muted-foreground bg-transparent";
}

function BusinessDashboardPage() {
  const navigate = useNavigate();
  const { logout, authUser, isLoading } = useAuth();
  const { lang } = useLang();
  const pt = lang === "pt";
  const guide = useGuide("business", { enabled: !isLoading && !!authUser, lang });
  const fetchBookings = useServerFn(getOwnerBookings);
  const {
    data: bookings = [],
    isPending: loading,
    isError: error,
    refetch,
  } = useQuery({
    queryKey: ["owner-bookings", authUser?.id],
    queryFn: () => fetchBookings(),
    enabled: !isLoading && !!authUser?.id,
    staleTime: 30_000,
  });
  const load = async () => {
    await refetch();
  };
  const [busy, setBusy] = useState<string | null>(null);
  const { status: filter, reward: rewardParam } = Route.useSearch();
  const setFilter = (status: BookingStatus | "all") =>
    void navigate({ to: "/business-dashboard", search: { status } });
  const [detail, setDetail] = useState<Booking | null>(null);
  const [reasonAction, setReasonAction] = useState<{
    booking: Booking;
    decision: "rejected" | "cancelled";
  } | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const decide = async (booking: Booking, decision: "confirmed" | "completed" | "no_show") => {
    setBusy(booking.id);
    try {
      await decideBooking(booking.id, decision);
      await load();
      toast.success(pt ? "Reserva atualizada." : "Booking updated.");
    } catch (err) {
      toast.error(decisionError(err instanceof Error ? err.message : "", pt));
    } finally {
      setBusy(null);
    }
  };

  const submitReason = async () => {
    if (!reasonAction) return;
    if (!reason.trim()) {
      setReasonError(pt ? "Indica um motivo." : "Please provide a reason.");
      return;
    }
    setBusy(reasonAction.booking.id);
    setReasonError("");
    try {
      await decideBooking(reasonAction.booking.id, reasonAction.decision, reason);
      await load();
      toast.success(pt ? "Reserva atualizada." : "Booking updated.");
      setReasonAction(null);
      setReason("");
    } catch (err) {
      setReasonError(decisionError(err instanceof Error ? err.message : "", pt));
    } finally {
      setBusy(null);
    }
  };

  const labels: Record<BookingStatus, string> = {
    pending: pt ? "Pendente" : "Pending",
    confirmed: pt ? "Confirmada" : "Confirmed",
    rejected: pt ? "Rejeitada" : "Rejected",
    cancelled: pt ? "Cancelada" : "Cancelled",
    completed: pt ? "Concluída" : "Completed",
    no_show: pt ? "Não compareceu" : "No-show",
  };
  const filterLabels: Record<BookingStatus | "all", string> = {
    all: pt ? "Todas" : "All",
    ...labels,
  };
  const isPast = (b: Booking) => bookingHasStarted(b.date, b.time);
  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);
  const counts = bookingMetrics(bookings);
  const openBookings = (status: BookingStatus | "all") => {
    setFilter(status);
    document.getElementById("business-bookings")?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-background sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-2 flex-wrap">
          <Store className="size-5 text-primary" />
          <span className="font-bold flex-1">
            {pt ? "Painel do Negócio" : "Business Dashboard"}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="text-foreground"
            aria-label={pt ? "Voltar à Home" : "Back to Home"}
            onClick={() => navigate({ to: "/home" })}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <ThemeToggle />
          <LanguageToggle />
          <UserMenu />
          <NotificationsBell />
          <Button
            variant="ghost"
            size="icon"
            className="text-foreground"
            aria-label={pt ? "Sair" : "Sign out"}
            onClick={() => void logout().then(() => navigate({ to: "/login", replace: true }))}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-10">
        <div className="space-y-2">
          <p className="eyebrow text-muted-foreground">
            {pt ? "Balcão" : "Front desk"} ·{" "}
            <time dateTime={new Date().toISOString().slice(0, 10)}>
              {new Date().toLocaleDateString(pt ? "pt-PT" : "en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </time>
          </p>
          <h1 className="text-3xl sm:text-4xl">
            {pt ? "Painel do negócio" : "Business dashboard"}
          </h1>
        </div>
        <section className="space-y-4" aria-label={pt ? "Resumo de reservas" : "Bookings summary"}>
          <h2 className="text-xl">{pt ? "Resumo de reservas" : "Bookings summary"}</h2>
          {loading ? (
            <p aria-busy="true">{pt ? "A carregar reservas…" : "Loading bookings…"}</p>
          ) : error ? (
            <div role="alert">
              <p>{pt ? "Não foi possível carregar as métricas." : "Could not load metrics."}</p>
              <Button variant="outline" onClick={() => void load()}>
                {pt ? "Tentar novamente" : "Retry"}
              </Button>
            </div>
          ) : (
            <>
              <dl className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <div className="rounded-lg bg-foreground text-background p-5 flex flex-col justify-between gap-4">
                  <dt className="eyebrow text-background/80">
                    {pt ? "Pedidos pendentes" : "Pending requests"}
                  </dt>
                  <dd className="font-mono text-5xl font-bold tabular-nums text-background">
                    {counts.pending}
                  </dd>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {STATUS_FILTERS.filter((s) => s !== "pending").map((s) => (
                    <div key={s} className="bg-card border border-border rounded-lg p-3">
                      <dt className="eyebrow text-muted-foreground">{filterLabels[s]}</dt>
                      <dd className="font-mono text-3xl font-bold tabular-nums">{counts[s]}</dd>
                    </div>
                  ))}
                  <div className="bg-card border border-border rounded-lg p-3">
                    <dt className="eyebrow text-muted-foreground">
                      {pt ? "Confirmadas futuras" : "Upcoming confirmed"}
                    </dt>
                    <dd className="font-mono text-3xl font-bold tabular-nums">{counts.upcoming}</dd>
                  </div>
                </div>
              </dl>
              {!bookings.length && (
                <p className="text-muted-foreground">
                  {pt ? "Ainda não há reservas." : "No bookings yet."}
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => openBookings("pending")}>
              <Check className="size-4" />
              {pt ? "Abrir reservas pendentes" : "Open pending bookings"}
            </Button>
            <Button variant="outline" onClick={() => openBookings("all")}>
              <CalendarIcon className="size-4" />
              {pt ? "Ver todas as reservas" : "View all bookings"}
            </Button>
          </div>
        </section>
        <BusinessManagement />
        {!loading && !error && (
          <section className="space-y-3">
            <p className="eyebrow text-muted-foreground">
              {pt ? "Últimos pedidos" : "Latest requests"}
            </p>
            <h2 className="text-xl">{pt ? "Reservas recentes" : "Recent bookings"}</h2>
            {!bookings.length ? (
              <p className="text-muted-foreground">
                {pt ? "Sem reservas recentes." : "No recent bookings."}
              </p>
            ) : (
              <ul className="divide-y divide-border bg-card border border-border rounded-lg">
                {bookings.slice(0, 5).map((b) => (
                  <li key={b.id} className="px-4 py-3">
                    <Button
                      variant="link"
                      className="h-auto p-0 whitespace-normal text-left"
                      onClick={() => setDetail(b)}
                    >
                      {b.experienceTitle[lang] || b.code}
                    </Button>
                    <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono tabular-nums">
                        {b.code} · {new Date(b.createdAt).toLocaleString(pt ? "pt-PT" : "en-GB")}
                      </span>
                      <Badge variant="outline" className={statusChipClass(b.status)}>
                        {labels[b.status]}
                      </Badge>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section id="business-bookings" className="border-t pt-6 space-y-4 scroll-mt-24">
          <div
            className="flex justify-between items-center gap-3 flex-wrap"
            data-guide="biz-bookings"
          >
            <div>
              <p className="eyebrow text-muted-foreground">
                {pt ? "Balcão · pedidos" : "Front desk · requests"}
              </p>
              <h2 className="text-xl">{pt ? "Reservas" : "Bookings"}</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void load()}
              aria-label={pt ? "Atualizar" : "Refresh"}
            >
              <RefreshCw className="size-4" />
            </Button>
          </div>
          <div
            className="flex gap-2 flex-wrap"
            role="group"
            aria-label={pt ? "Filtrar por estado" : "Filter by status"}
          >
            {STATUS_FILTERS.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={filter === s ? "default" : "outline"}
                onClick={() => setFilter(s)}
                aria-pressed={filter === s}
              >
                {filterLabels[s]}{" "}
                <span className="font-mono tabular-nums">
                  ({loading || error ? "—" : counts[s]})
                </span>
              </Button>
            ))}
          </div>
          {loading ? (
            <p aria-busy="true">{pt ? "A carregar reservas…" : "Loading bookings…"}</p>
          ) : error ? (
            <div role="alert">
              <p>{pt ? "Não foi possível carregar as reservas." : "Could not load bookings."}</p>
              <Button variant="outline" onClick={() => void load()}>
                {pt ? "Tentar novamente" : "Retry"}
              </Button>
            </div>
          ) : !filtered.length ? (
            <p className="text-muted-foreground">
              {pt ? "Sem reservas neste estado." : "No bookings in this state."}
            </p>
          ) : (
            <ul className="divide-y divide-border bg-card border border-border rounded-lg">
              {filtered.map((b) => (
                <li key={b.id} className="p-4 space-y-2">
                  <div className="flex justify-between gap-3 flex-wrap">
                    <Button
                      variant="link"
                      className="h-auto p-0 text-left font-semibold break-words whitespace-normal"
                      onClick={() => setDetail(b)}
                    >
                      {b.experienceTitle[lang]}
                    </Button>
                    <Badge variant="outline" className={statusChipClass(b.status)}>
                      {labels[b.status]}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{b.code}</p>
                  <p className="text-sm">
                    <span className="font-mono tabular-nums">
                      {b.date} · {b.time}
                    </span>{" "}
                    · <span className="font-mono tabular-nums">{b.people}</span>{" "}
                    {pt ? "pessoas" : "people"} · {pt ? "criada em" : "created"}{" "}
                    <span className="font-mono tabular-nums">
                      {new Date(b.createdAt).toLocaleDateString(lang)}
                    </span>
                  </p>
                  <p className="text-sm break-words">
                    {b.customerName}
                    {b.customerPhone ? ` · ${b.customerPhone}` : ""}
                    {b.customerEmail ? ` · ${b.customerEmail}` : ""}
                  </p>
                  {b.decisionReason && (
                    <p className="text-sm text-muted-foreground">
                      {pt ? "Motivo: " : "Reason: "}
                      {bookingReasonText(b.decisionReason, lang)}
                    </p>
                  )}
                  <div className="flex justify-between gap-3 items-center flex-wrap">
                    <strong className="font-mono tabular-nums">
                      {b.totalMzn.toLocaleString(lang)} MZN
                    </strong>
                    <div className="flex gap-2 flex-wrap">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(b)}>
                        {pt ? "Detalhes" : "Details"}
                      </Button>
                      {b.status === "pending" && (
                        <>
                          <Button
                            disabled={busy === b.id}
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setReason("");
                              setReasonError("");
                              setReasonAction({ booking: b, decision: "rejected" });
                            }}
                          >
                            <X className="size-4" />
                            {pt ? "Rejeitar" : "Reject"}
                          </Button>
                          <Button
                            disabled={busy === b.id}
                            size="sm"
                            onClick={() => void decide(b, "confirmed")}
                          >
                            <Check className="size-4" />
                            {pt ? "Confirmar" : "Confirm"}
                          </Button>
                        </>
                      )}
                      {b.status === "confirmed" && (
                        <>
                          <Button
                            disabled={busy === b.id}
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setReason("");
                              setReasonError("");
                              setReasonAction({ booking: b, decision: "cancelled" });
                            }}
                          >
                            <Ban className="size-4" />
                            {pt ? "Cancelar" : "Cancel"}
                          </Button>
                          {isPast(b) && (
                            <>
                              <Button
                                disabled={busy === b.id}
                                variant="outline"
                                size="sm"
                                onClick={() => void decide(b, "completed")}
                              >
                                <Flag className="size-4" />
                                {pt ? "Concluir" : "Complete"}
                              </Button>
                              <Button
                                disabled={busy === b.id}
                                variant="outline"
                                size="sm"
                                onClick={() => void decide(b, "no_show")}
                              >
                                <UserX className="size-4" />
                                {pt ? "Não compareceu" : "No-show"}
                              </Button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <BusinessRewards
          openNew={rewardParam}
          onOpenNewHandled={() =>
            void navigate({
              to: "/business-dashboard",
              search: { status: filter },
              replace: true,
            })
          }
        />
        {guide.open && (
          <Suspense fallback={null}>
            <OnboardingGuide steps={GUIDE_STEPS.business} lang={lang} onClose={guide.close} />
          </Suspense>
        )}
      </main>

      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogTitle>{pt ? "Detalhes da reserva" : "Booking details"}</DialogTitle>
          <DialogDescription>{detail?.code}</DialogDescription>
          {detail && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">{pt ? "Atividade" : "Activity"}</dt>
              <dd className="break-words">{detail.experienceTitle[lang]}</dd>
              <dt className="text-muted-foreground">{pt ? "Data e hora" : "Date and time"}</dt>
              <dd>
                {detail.date} · {detail.time}
              </dd>
              <dt className="text-muted-foreground">{pt ? "Participantes" : "Participants"}</dt>
              <dd>{detail.people}</dd>
              <dt className="text-muted-foreground">{pt ? "Total" : "Total"}</dt>
              <dd>{detail.totalMzn.toLocaleString(lang)} MZN</dd>
              <dt className="text-muted-foreground">{pt ? "Estado" : "Status"}</dt>
              <dd>{labels[detail.status]}</dd>
              <dt className="text-muted-foreground">{pt ? "Criada em" : "Created"}</dt>
              <dd>{new Date(detail.createdAt).toLocaleString(lang)}</dd>
              <dt className="text-muted-foreground">{pt ? "Cliente" : "Customer"}</dt>
              <dd className="break-words">{detail.customerName}</dd>
              {detail.customerPhone && (
                <>
                  <dt className="text-muted-foreground">{pt ? "Telefone" : "Phone"}</dt>
                  <dd>{detail.customerPhone}</dd>
                </>
              )}
              {detail.customerEmail && (
                <>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="break-words">{detail.customerEmail}</dd>
                </>
              )}
              {detail.notes && (
                <>
                  <dt className="text-muted-foreground">{pt ? "Notas" : "Notes"}</dt>
                  <dd className="whitespace-pre-line break-words">{detail.notes}</dd>
                </>
              )}
              {detail.decisionReason && (
                <>
                  <dt className="text-muted-foreground">{pt ? "Motivo" : "Reason"}</dt>
                  <dd className="break-words">{bookingReasonText(detail.decisionReason, lang)}</dd>
                </>
              )}
            </dl>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={reasonAction !== null}
        onOpenChange={(open) => {
          if (!open) setReasonAction(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogTitle>
            {reasonAction?.decision === "rejected"
              ? pt
                ? "Rejeitar reserva"
                : "Reject booking"
              : pt
                ? "Cancelar reserva confirmada"
                : "Cancel confirmed booking"}
          </DialogTitle>
          <DialogDescription>
            {reasonAction?.decision === "rejected"
              ? pt
                ? "O motivo é obrigatório e será partilhado com o turista."
                : "A reason is required and will be shared with the tourist."
              : pt
                ? "A reserva fica no histórico. O motivo é obrigatório e será partilhado com o turista. Não há reembolsos automáticos."
                : "The booking stays in the history. A reason is required and will be shared with the tourist. No automatic refunds."}
          </DialogDescription>
          <p className="font-mono text-xs text-muted-foreground">{reasonAction?.booking.code}</p>
          <Textarea
            aria-label={pt ? "Motivo" : "Reason"}
            placeholder={pt ? "Escreve o motivo…" : "Write the reason…"}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {reasonError && (
            <p role="alert" className="text-destructive text-sm">
              {reasonError}
            </p>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setReasonAction(null)}>
              {pt ? "Voltar" : "Back"}
            </Button>
            <Button
              variant="destructive"
              disabled={busy === reasonAction?.booking.id}
              onClick={() => void submitReason()}
            >
              {reasonAction?.decision === "rejected"
                ? pt
                  ? "Confirmar rejeição"
                  : "Confirm rejection"
                : pt
                  ? "Confirmar cancelamento"
                  : "Confirm cancellation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
