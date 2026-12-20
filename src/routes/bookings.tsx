import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarCheck,
  Clock,
  Compass,
  Mail,
  MapPin,
  Phone,
  Users,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AppSidebar } from "@/components/AppSidebar";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { useLang } from "@/contexts/LanguageContext";
import {
  bookingReasonText,
  cancelMyBooking,
  fetchMyBookings,
  type Booking,
  type BookingStatus,
} from "@/lib/bookings";
import { requireAuthenticatedUser } from "@/lib/auth";
import { isPastDay } from "@/lib/maputo-date";
import { BackButton } from "@/components/BackButton";

export const Route = createFileRoute("/bookings")({
  head: () => ({
    meta: [
      { title: "As Minhas Reservas — Rovuma GO" },
      {
        name: "description",
        content: "Acompanha as tuas reservas de experiências comunitárias em Moçambique.",
      },
      { property: "og:title", content: "As Minhas Reservas — Rovuma GO" },
      {
        property: "og:description",
        content: "Acompanha as tuas reservas de experiências comunitárias em Moçambique.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  ssr: false,
  beforeLoad: requireAuthenticatedUser,
  component: BookingsPage,
});

const STATUS_STYLE: Record<BookingStatus, { pt: string; en: string; className: string }> = {
  pending: {
    pt: "Pendente",
    en: "Pending",
    className: "bg-transparent border-attention text-attention",
  },
  confirmed: {
    pt: "Confirmada",
    en: "Confirmed",
    className: "bg-primary border-primary text-primary-foreground",
  },
  rejected: {
    pt: "Rejeitada",
    en: "Rejected",
    className: "bg-transparent border-destructive text-destructive",
  },
  cancelled: {
    pt: "Cancelada",
    en: "Cancelled",
    className: "bg-transparent border-border text-muted-foreground",
  },
  completed: {
    pt: "Concluída",
    en: "Completed",
    className: "bg-transparent border-border text-muted-foreground",
  },
  no_show: {
    pt: "Não compareceu",
    en: "No-show",
    className: "bg-transparent border-border text-muted-foreground",
  },
};

type TabId = "all" | "pending" | "confirmed" | "closed";

const TABS: { id: TabId; pt: string; en: string; match: (s: BookingStatus) => boolean }[] = [
  { id: "all", pt: "Todas", en: "All", match: () => true },
  { id: "pending", pt: "Pendentes", en: "Pending", match: (s) => s === "pending" },
  { id: "confirmed", pt: "Confirmadas", en: "Confirmed", match: (s) => s === "confirmed" },
  {
    id: "closed",
    pt: "Encerradas",
    en: "Closed",
    match: (s) => s === "completed" || s === "rejected" || s === "cancelled" || s === "no_show",
  },
];

function BookingsPage() {
  const { lang } = useLang();
  const pt = lang === "pt";
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<TabId>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setBookings(await fetchMyBookings());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const t = TABS.find((x) => x.id === tab)!;
    return bookings.filter((b) => t.match(b.status));
  }, [bookings, tab]);

  const open = bookings.find((b) => b.id === openId) ?? null;

  // Next booking (pending or confirmed, today or later in Mozambique time): the list comes newest
  // date first, so the next one is the last match.
  const featured = useMemo(() => {
    const upcoming = visible.filter(
      (b) => (b.status === "pending" || b.status === "confirmed") && !isPastDay(b.date),
    );
    return upcoming.length ? upcoming[upcoming.length - 1] : null;
  }, [visible]);
  const others = featured ? visible.filter((b) => b.id !== featured.id) : visible;
  const openBooking = (id: string) => {
    setCancelError(null);
    setOpenId(id);
  };

  const doCancel = async () => {
    if (!open) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelMyBooking(open.id);
      setConfirmCancel(false);
      await load();
    } catch {
      setCancelError(
        pt
          ? "Não foi possível cancelar. Só reservas pendentes podem ser canceladas."
          : "Couldn't cancel. Only pending bookings can be cancelled.",
      );
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  const peopleLabel = (n: number) =>
    `${n} ${n > 1 ? (pt ? "participantes" : "participants") : pt ? "participante" : "participant"}`;

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-40 border-b bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <AppSidebar />
            <BackButton fallback="/dashboard" showLabel />
          </div>
          <div className="flex items-center gap-1">
            <NotificationsBell />
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <header className="mb-6">
          <p className="eyebrow text-primary">
            {pt ? "A minha casa · Reservas" : "My home · Bookings"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight flex items-center gap-3">
            <CalendarCheck className="size-8 text-primary" aria-hidden="true" />
            {pt ? "As minhas reservas" : "My bookings"}
          </h1>
          <p className="text-muted-foreground mt-2">
            {pt
              ? "Todas as reservas que fizeste, com o respetivo código e estado."
              : "Every booking you made, with its code and status."}
          </p>
        </header>

        <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)} className="mb-5">
          <TabsList
            aria-label={pt ? "Estado da reserva" : "Booking status"}
            className="h-auto flex-wrap justify-start"
          >
            {TABS.map((t) => {
              const count = bookings.filter((b) => t.match(b.status)).length;
              return (
                <TabsTrigger key={t.id} value={t.id} className="text-sm px-2 sm:px-3">
                  {pt ? t.pt : t.en}{" "}
                  <span className="ml-1 font-mono tabular-nums text-muted-foreground">
                    ({count})
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Card
                key={i}
                className="h-28 animate-pulse rounded-lg border-border shadow-none bg-muted/40"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <Card
            role="alert"
            className="rounded-lg border-border shadow-none p-6 text-center space-y-3"
          >
            <p className="text-sm text-muted-foreground">
              {pt
                ? "Não foi possível carregar as tuas reservas."
                : "We couldn't load your bookings."}
            </p>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              {pt ? "Carregar novamente" : "Reload"}
            </Button>
          </Card>
        )}

        {!loading && !error && visible.length === 0 && (
          <Card className="texture-topo rounded-lg border-border shadow-none p-8 text-center space-y-3">
            <Calendar className="size-10 mx-auto text-muted-foreground/40" />
            <p className="font-semibold">{pt ? "Sem reservas" : "No bookings"}</p>
            <p className="text-sm text-muted-foreground">
              {bookings.length === 0
                ? pt
                  ? "Explora as experiências e reserva a primeira."
                  : "Explore the experiences and book your first one."
                : pt
                  ? "Não há reservas neste separador."
                  : "There are no bookings in this tab."}
            </p>
            {bookings.length === 0 && (
              <Button
                className="bg-primary text-primary-foreground border-0"
                onClick={() => navigate({ to: "/experiences" })}
              >
                {pt ? "Ver experiências" : "Browse experiences"}
              </Button>
            )}
          </Card>
        )}

        {!loading && !error && featured && (
          <section aria-labelledby="next-booking" className="mb-6">
            <p id="next-booking" className="eyebrow text-muted-foreground mb-2">
              {pt ? "Próxima reserva" : "Next booking"}
            </p>
            <div
              role="button"
              tabIndex={0}
              aria-label={`${pt ? "Abrir reserva" : "Open booking"} ${featured.code}`}
              onClick={() => openBooking(featured.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setOpenId(featured.id);
              }}
              className="flex flex-col md:flex-row rounded-lg border border-border bg-card text-card-foreground overflow-hidden cursor-pointer hover:border-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex-1 min-w-0 flex flex-col sm:flex-row">
                {featured.image && (
                  <img
                    src={featured.image}
                    alt=""
                    className="h-36 sm:h-auto sm:w-40 object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div className="flex-1 min-w-0 p-5">
                  <Badge variant="outline" className={STATUS_STYLE[featured.status].className}>
                    {STATUS_STYLE[featured.status][lang]}
                  </Badge>
                  <h2 className="mt-2 font-bold text-xl leading-tight">
                    {featured.experienceTitle[lang]}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">{featured.host}</p>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {featured.destinationName ?? featured.location}
                    </span>
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 p-5 md:w-72 shrink-0 border-t-2 md:border-t-0 md:border-l-2 border-dashed border-border">
                <div>
                  <dt className="eyebrow text-muted-foreground">{pt ? "Data" : "Date"}</dt>
                  <dd className="font-mono tabular-nums font-semibold">{featured.date}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-muted-foreground">{pt ? "Hora" : "Time"}</dt>
                  <dd className="font-mono tabular-nums font-semibold">{featured.time}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-muted-foreground">{pt ? "Pessoas" : "People"}</dt>
                  <dd className="font-mono tabular-nums font-semibold">{featured.people}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-muted-foreground">Total</dt>
                  <dd className="font-mono tabular-nums font-semibold">
                    {featured.totalMzn.toLocaleString()} MZN
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="eyebrow text-muted-foreground">{pt ? "Código" : "Code"}</dt>
                  <dd className="font-mono tabular-nums text-lg font-bold tracking-wider">
                    {featured.code}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}

        {!loading && !error && others.length > 0 && (
          <ul className="rounded-lg border border-border bg-card divide-y divide-border">
            {others.map((b) => {
              const status = STATUS_STYLE[b.status];
              return (
                <li key={b.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt ? "Abrir reserva" : "Open booking"} ${b.code}`}
                    onClick={() => openBooking(b.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setOpenId(b.id);
                    }}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {b.code}
                      </p>
                      <p className="font-semibold leading-tight truncate">
                        {b.experienceTitle[lang]}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {b.host} · {b.destinationName ?? b.location}
                      </p>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-muted-foreground flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3" aria-hidden="true" />
                        {b.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        {b.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="size-3" aria-hidden="true" />
                        <span className="sr-only">{peopleLabel(b.people)}</span>
                        <span aria-hidden="true">{b.people}</span>
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold w-28 text-right">
                      {b.totalMzn.toLocaleString()} MZN
                    </span>
                    <Badge variant="outline" className={status.className}>
                      {status[lang]}
                    </Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog
        open={!!open}
        onOpenChange={(o) => {
          if (!o) setOpenId(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <span className="font-mono text-xs text-muted-foreground">
                    {pt ? "Código" : "Code"}: {open.code}
                  </span>
                  <Badge variant="outline" className={STATUS_STYLE[open.status].className}>
                    {STATUS_STYLE[open.status][lang]}
                  </Badge>
                </div>
                <DialogTitle className="text-left">{open.experienceTitle[lang]}</DialogTitle>
                <DialogDescription className="text-left">
                  {open.experienceDescription[lang] || (pt ? "Sem descrição." : "No description.")}
                </DialogDescription>
              </DialogHeader>
              {open.image && (
                <img src={open.image} alt="" className="w-full h-40 object-cover rounded-lg" />
              )}
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Info
                  label={pt ? "Destino" : "Destination"}
                  value={open.destinationName ?? open.location}
                />
                <Info label={pt ? "Negócio" : "Business"} value={open.host} />
                <Info label={pt ? "Data" : "Date"} value={open.date} />
                <Info label={pt ? "Hora" : "Time"} value={open.time} />
                <Info label={pt ? "Participantes" : "Participants"} value={String(open.people)} />
                <Info label="Total" value={`${open.totalMzn.toLocaleString()} MZN`} />
              </dl>
              {(open.hostPhone || open.hostEmail) && (
                <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {pt ? "Contacto do negócio" : "Business contact"}
                  </p>
                  {open.hostPhone && (
                    <a
                      href={`tel:${open.hostPhone}`}
                      className="flex items-center gap-2 hover:text-primary"
                    >
                      <Phone className="size-3" />
                      {open.hostPhone}
                    </a>
                  )}
                  {open.hostEmail && (
                    <a
                      href={`mailto:${open.hostEmail}`}
                      className="flex items-center gap-2 hover:text-primary"
                    >
                      <Mail className="size-3" />
                      {open.hostEmail}
                    </a>
                  )}
                </div>
              )}
              {open.status === "rejected" && (
                <p className="text-xs text-muted-foreground">
                  {pt
                    ? "Esta reserva foi rejeitada pelo anfitrião."
                    : "This booking was rejected by the host."}
                </p>
              )}
              {open.decisionReason && (
                <p className="text-xs text-muted-foreground">
                  {pt ? "Motivo: " : "Reason: "}
                  {bookingReasonText(open.decisionReason, lang)}
                </p>
              )}
              {open.status === "confirmed" && (
                <p className="text-xs text-muted-foreground">
                  {pt
                    ? "Reservas confirmadas não podem ser canceladas aqui. Contacta o negócio."
                    : "Confirmed bookings can't be cancelled here. Contact the business."}
                </p>
              )}
              {cancelError && <p className="text-sm text-destructive">{cancelError}</p>}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    navigate({ to: "/experience/$id", params: { id: open.experienceId } })
                  }
                >
                  <Compass className="size-4 mr-1" />
                  {pt ? "Ver experiência" : "View experience"}
                </Button>
                {open.destinationSlug && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate({ to: "/map", search: { destination: open.destinationSlug! } })
                    }
                  >
                    <MapPin className="size-4 mr-1" />
                    {pt ? "Ver destino" : "View destination"}
                  </Button>
                )}
                {open.status === "pending" && (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="ml-auto"
                    onClick={() => setConfirmCancel(true)}
                  >
                    <XCircle className="size-4 mr-1" />
                    {pt ? "Cancelar" : "Cancel"}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pt ? "Confirmar cancelamento" : "Confirm cancellation"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pt
                ? `Queres mesmo cancelar a reserva ${open?.code ?? ""}? Os lugares serão libertados e esta ação não pode ser desfeita.`
                : `Do you really want to cancel booking ${open?.code ?? ""}? The seats will be released and this can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>{pt ? "Voltar" : "Back"}</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={(e) => {
                e.preventDefault();
                void doCancel();
              }}
            >
              {cancelling
                ? pt
                  ? "A cancelar…"
                  : "Cancelling…"
                : pt
                  ? "Confirmar cancelamento"
                  : "Confirm cancellation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}
