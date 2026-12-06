import { Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { activityMetrics } from "@/lib/business-dashboard";
import { useServerFn } from "@tanstack/react-start";
import { Calendar, Edit, Plus, Save, RefreshCw, Trash2, Image as ImageIcon } from "lucide-react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useQuery } from "@tanstack/react-query";
import { ContentChecklist } from "@/components/ContentChecklist";
import { CommissionCard } from "@/components/CommissionCard";
import { ContentPhotos } from "@/components/ContentPhotos";
import { BusinessOwnerProofs } from "@/components/BusinessOwnerProofs";
import { BUSINESS_PROOF_ENABLED } from "@/lib/business-proof";

const SponsoredSection = lazy(() =>
  import("@/components/SponsoredSection").then((m) => ({ default: m.SponsoredSection })),
);
import { fetchReadiness, type ExperienceMissing } from "@/lib/content";
import { AVAILABILITY_TXT, CONTENT_TXT } from "@/lib/page-texts";
import { toast } from "sonner";
import { invalidateExperiencesCatalogue } from "@/hooks/useExperiences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/contexts/LanguageContext";
import { formatPrice } from "@/lib/price";
import {
  getBusinessManagement,
  saveBusinessProfile,
  saveBusinessActivity,
  saveBusinessAvailability,
  setSlotAcceptsNewBookings,
  deleteBusinessAvailability,
} from "@/lib/business-management.functions";
import {
  activityCategories,
  profileSchema,
  activitySchema,
  availabilitySchema,
  managementError,
  timeOrderError,
  type ActivityInput,
  type AvailabilityInput,
} from "@/lib/business-management";

type Management = Awaited<ReturnType<typeof getBusinessManagement>>;
type Business = Management["businesses"][number];
type Activity = Management["activities"][number];
type Slot = Management["availability"][number];
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium min-w-0">
      {label}
      {children}
    </label>
  );
}
function Options({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
const obj = (value: unknown, key: string) =>
  value && typeof value === "object" && key in value
    ? String((value as Record<string, unknown>)[key] ?? "")
    : "";
const statusText = (status: string, pt: boolean) =>
  ({
    approved: pt ? "Aprovado" : "Approved",
    pending: pt ? "Pendente" : "Pending",
    rejected: pt ? "Rejeitado" : "Rejected",
    suspended: pt ? "Suspenso" : "Suspended",
  })[status] ?? status;

export function BusinessManagement() {
  const { lang } = useLang();
  const pt = lang === "pt";
  const fetchData = useServerFn(getBusinessManagement);
  const [data, setData] = useState<Management | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState("");
  const [editor, setEditor] = useState<Activity | "new" | null>(null);
  const [schedule, setSchedule] = useState<Activity | null>(null);
  const [profile, setProfile] = useState(false);
  // Photos dialog: the business itself, or one activity.
  const [photos, setPhotos] = useState<Activity | "business" | null>(null);
  // Bumped after every save so the "ready to publish" list reloads.
  const [readyVersion, setReadyVersion] = useState(0);
  const saved = () => {
    invalidateExperiencesCatalogue();
    setReadyVersion((v) => v + 1);
    toast.success(pt ? "Alterações guardadas." : "Changes saved.");
  };
  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setData(await fetchData());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [fetchData]);
  useEffect(() => {
    void load();
  }, [load]);
  const business = data?.businesses.find((b) => b.id === selected) ?? data?.businesses[0];
  if (loading && !data)
    return <p aria-busy="true">{pt ? "A carregar o negócio…" : "Loading business…"}</p>;
  if (error)
    return (
      <div role="alert" className="space-y-3">
        <p>{pt ? "Não foi possível carregar o negócio." : "Could not load your business."}</p>
        <Button onClick={() => void load()}>
          <RefreshCw />
          {pt ? "Tentar novamente" : "Retry"}
        </Button>
      </div>
    );
  if (!data || !business)
    return (
      <p className="text-muted-foreground">
        {pt
          ? "Não existe um negócio associado à tua conta."
          : "No business is associated with your account."}
      </p>
    );
  const activities = data.activities.filter((a) => a.business_id === business.id);
  const metrics = activityMetrics(
    activities,
    data.availability.filter((s) => activities.some((a) => a.id === s.experience_id)),
    [business],
  );
  return (
    <div className="space-y-8" aria-busy={loading}>
      {data.businesses.length > 1 && (
        <Options
          label={pt ? "Negócio" : "Business"}
          value={business.id}
          onChange={setSelected}
          options={data.businesses.map((b) => ({ value: b.id, label: b.name }))}
        />
      )}
      <section className="space-y-4 bg-card border border-border rounded-lg p-5">
        <div className="flex justify-between items-start gap-3 flex-wrap">
          <div>
            <p className="eyebrow text-muted-foreground">{pt ? "O meu negócio" : "My business"}</p>
            <h2 className="text-2xl break-words">{business.name}</h2>
            <Badge
              variant="outline"
              className={
                business.status === "approved"
                  ? "mt-2 border-transparent bg-primary text-primary-foreground"
                  : business.status === "pending"
                    ? "mt-2 border-attention text-attention"
                    : business.status === "rejected"
                      ? "mt-2 border-destructive text-destructive"
                      : "mt-2 border-border text-muted-foreground"
              }
            >
              {statusText(business.status, pt)}
            </Badge>
          </div>
          <Button variant="outline" data-guide="biz-profile" onClick={() => setProfile(true)}>
            <Edit className="size-4" />
            {pt ? "Editar perfil" : "Edit profile"}
          </Button>
        </div>
        {business.status !== "approved" && (
          <p role="status" className="text-sm text-muted-foreground">
            {pt
              ? "O perfil e as atividades podem ser guardados, mas só ficam públicos após aprovação do negócio."
              : "Profile and activities can be saved, but are only public after business approval."}
          </p>
        )}
        {business.rejection_reason && (
          <p role="alert" className="text-destructive">
            {pt ? "Motivo: " : "Reason: "}
            {business.rejection_reason}
          </p>
        )}
        <p className="whitespace-pre-line text-muted-foreground">{business.description}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground border-t border-border pt-3">
          <span>{business.category}</span>
          <span>{business.province}</span>
          <span>{obj(business.location, "address")}</span>
          <span>{obj(business.contact, "phone")}</span>
          <span>{obj(business.contact, "email")}</span>
        </div>
      </section>
      {BUSINESS_PROOF_ENABLED && <BusinessOwnerProofs key={business.id} businessId={business.id} />}
      <section
        className="space-y-4"
        aria-label={pt ? "Resumo de atividades e horários" : "Activities and schedules summary"}
      >
        <p className="eyebrow text-muted-foreground">
          {pt ? "Atividades · horários" : "Activities · schedules"}
        </p>
        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            [pt ? "Atividades comerciais" : "Commercial activities", metrics.total],
            [pt ? "Atividades ativas" : "Active activities", metrics.active],
            [pt ? "Atividades inativas" : "Inactive activities", metrics.inactive],
            [
              pt ? "Horários abertos a novas reservas" : "Schedules open to new bookings",
              metrics.open,
            ],
            [
              pt ? "Horários fechados a novas reservas" : "Schedules closed to new bookings",
              metrics.closed,
            ],
            [
              pt ? "Outros horários indisponíveis" : "Other unavailable schedules",
              metrics.unavailable,
            ],
          ].map(([label, value]) => (
            <div key={label} className="bg-card border border-border rounded-lg p-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-mono text-3xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div
          className="flex flex-wrap gap-2"
          aria-label={pt ? "Ações rápidas de gestão" : "Management quick actions"}
        >
          <Button variant="outline" onClick={() => setEditor("new")}>
            <Plus className="size-4" />
            {pt ? "Criar atividade comercial" : "Create commercial activity"}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              document.getElementById("business-activities")?.scrollIntoView({ block: "start" })
            }
          >
            <Edit className="size-4" />
            {pt ? "Gerir atividades" : "Manage activities"}
          </Button>
          <Options
            value=""
            label={pt ? "Gerir disponibilidade" : "Manage availability"}
            onChange={(id) => setSchedule(activities.find((a) => a.id === id) ?? null)}
            options={activities.map((a) => ({
              value: a.id,
              label: pt ? a.title_pt : (a.title_en ?? a.title_pt),
            }))}
          />
        </div>
      </section>
      <CommissionCard
        businessId={business.id}
        examplePriceMzn={Number(activities.find((a) => Number(a.price_mzn) > 0)?.price_mzn ?? 1000)}
      />
      <Suspense fallback={null}>
        <SponsoredSection
          businessId={business.id}
          approved={business.status === "approved"}
          activities={activities.map((a) => ({
            id: a.id,
            title: pt ? a.title_pt : (a.title_en ?? a.title_pt),
          }))}
        />
      </Suspense>
      <section id="business-ready" className="space-y-3 scroll-mt-24">
        <div className="flex justify-between gap-3 flex-wrap items-center">
          <div>
            <p className="eyebrow text-muted-foreground">{pt ? "Publicação" : "Publishing"}</p>
            <h2 className="text-xl">{CONTENT_TXT[lang].readyTitle}</h2>
          </div>
          <Button variant="outline" onClick={() => setPhotos("business")}>
            <ImageIcon className="size-4" />
            {CONTENT_TXT[lang].photos}
          </Button>
        </div>
        <OwnerReadiness
          businessId={business.id}
          version={readyVersion}
          onFixBusiness={() => setProfile(true)}
          onFixExperience={(id, missing) => {
            const a = activities.find((x) => x.id === id);
            if (!a) return;
            if (missing.includes("schedule")) setSchedule(a);
            else if (missing.includes("photo")) setPhotos(a);
            else setEditor(a);
          }}
        />
      </section>
      <section id="business-activities" className="space-y-4 scroll-mt-24">
        <div className="flex justify-between gap-3 flex-wrap items-center">
          <div>
            <p className="eyebrow text-muted-foreground">{pt ? "Catálogo" : "Catalogue"}</p>
            <h2 className="text-xl">{pt ? "As Minhas Atividades" : "My Activities"}</h2>
          </div>
          <Button data-guide="biz-create" onClick={() => setEditor("new")}>
            <Plus className="size-4" />
            {pt ? "Criar atividade" : "Create activity"}
          </Button>
        </div>
        {!activities.length && (
          <p className="text-muted-foreground py-6">
            {pt ? "Ainda não tens atividades." : "You have no activities yet."}
          </p>
        )}
        <ul
          className={
            activities.length
              ? "divide-y divide-border bg-card border border-border rounded-lg"
              : "hidden"
          }
        >
          {activities.map((a) => (
            <li key={a.id} className="p-4 flex gap-4 flex-wrap items-center">
              {a.images?.[0] && (
                <img src={a.images[0]} alt="" className="size-16 rounded-md object-cover" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold break-words">
                  {lang === "pt" ? a.title_pt : (a.title_en ?? a.title_pt)}
                </h3>
                <p className="text-sm text-muted-foreground font-mono tabular-nums">
                  {formatPrice(Number(a.price_mzn), lang)} · {a.duration_hours}h · {a.capacity}{" "}
                  {pt ? "pessoas" : "people"}
                </p>
                <p className="eyebrow mt-1 text-muted-foreground">
                  {a.active ? (pt ? "Ativa" : "Active") : pt ? "Desativada" : "Inactive"} ·{" "}
                  {a.active && business.status === "approved"
                    ? pt
                      ? "Pública"
                      : "Public"
                    : pt
                      ? "Não pública"
                      : "Not public"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditor(a)}>
                <Edit className="size-4" />
                {pt ? "Editar" : "Edit"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSchedule(a)}>
                <Calendar className="size-4" />
                {pt ? "Disponibilidade" : "Availability"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPhotos(a)}>
                <ImageIcon className="size-4" />
                {CONTENT_TXT[lang].photos}
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <Dialog
        open={photos !== null}
        onOpenChange={(open) => {
          if (!open) setPhotos(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogTitle>
            {CONTENT_TXT[lang].photosTitle} ·{" "}
            {photos === "business"
              ? business.name
              : photos
                ? pt
                  ? photos.title_pt
                  : (photos.title_en ?? photos.title_pt)
                : ""}
          </DialogTitle>
          <DialogDescription>{CONTENT_TXT[lang].photosHint}</DialogDescription>
          {photos && (
            <ContentPhotos
              businessId={business.id}
              table={photos === "business" ? "businesses" : "experiences"}
              rowId={photos === "business" ? business.id : photos.id}
              images={(photos === "business" ? business.images : photos.images) ?? []}
              onChange={(images) => {
                setPhotos((p) => (p && p !== "business" ? { ...p, images } : p));
                void load();
                saved();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={profile} onOpenChange={setProfile}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogTitle>{pt ? "Editar perfil" : "Edit profile"}</DialogTitle>
          <DialogDescription>
            {pt
              ? "A decisão administrativa permanece inalterada."
              : "The administrative decision remains unchanged."}
          </DialogDescription>
          <ProfileForm
            business={business}
            data={data}
            onSaved={async () => {
              await load();
              saved();
              setProfile(false);
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogTitle>
            {editor === "new"
              ? pt
                ? "Criar atividade"
                : "Create activity"
              : pt
                ? "Editar atividade"
                : "Edit activity"}
          </DialogTitle>
          <DialogDescription>
            {pt
              ? "Atividade comercial · preço por pessoa em MZN"
              : "Commercial activity · price per person in MZN"}
          </DialogDescription>
          {editor && (
            <ActivityForm
              activity={editor === "new" ? null : editor}
              business={business}
              data={data}
              onSaved={async () => {
                await load();
                saved();
                setEditor(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={schedule !== null}
        onOpenChange={(open) => {
          if (!open) setSchedule(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogTitle>{pt ? "Disponibilidade" : "Availability"}</DialogTitle>
          <DialogDescription>
            {pt
              ? "Horários semanais recorrentes. Reservas existentes são preservadas."
              : "Recurring weekly schedules. Existing bookings are preserved."}
          </DialogDescription>
          {schedule && (
            <AvailabilityForm
              activity={schedule}
              slots={data.availability.filter((s) => s.experience_id === schedule.id)}
              reload={load}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProfileForm({
  business,
  data,
  onSaved,
}: {
  business: Business;
  data: Management;
  onSaved: () => Promise<void>;
}) {
  const { lang } = useLang();
  const pt = lang === "pt";
  const save = useServerFn(saveBusinessProfile);
  const [form, setForm] = useState({
    id: business.id,
    name: business.name,
    description: business.description ?? "",
    categoryCode: business.category_code ?? "",
    provinceId: business.province_id ?? "",
    address: obj(business.location, "address"),
    phone: obj(business.contact, "phone"),
    email: obj(business.contact, "email"),
    website: obj(business.contact, "website"),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = (
    key: "name" | "address" | "phone" | "email" | "website",
    label: string,
    type = "text",
  ) => (
    <Field label={label}>
      <Input
        aria-label={label}
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  );
  return (
    <form
      className="grid sm:grid-cols-2 gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await save({ data: profileSchema.parse(form) });
          await onSaved();
        } catch (err) {
          setError(managementError(err, pt));
        } finally {
          setBusy(false);
        }
      }}
    >
      {field("name", pt ? "Nome" : "Name")}
      <Field label={pt ? "Categoria" : "Category"}>
        <Options
          label={pt ? "Categoria" : "Category"}
          value={form.categoryCode}
          onChange={(categoryCode) => setForm({ ...form, categoryCode })}
          options={data.categories
            .filter((c) => c.active || c.code === business.category_code)
            .map((c) => ({ value: c.code, label: pt ? c.name_pt : c.name_en }))}
        />
      </Field>
      <Field label={pt ? "Província" : "Province"}>
        <Options
          label={pt ? "Província" : "Province"}
          value={form.provinceId}
          onChange={(provinceId) => setForm({ ...form, provinceId })}
          options={data.provinces
            .filter((p) => p.active || p.id === business.province_id)
            .map((p) => ({ value: p.id, label: pt ? p.name_pt : p.name_en }))}
        />
      </Field>
      {field("address", pt ? "Endereço" : "Address")}
      {field("phone", pt ? "Telefone" : "Phone")}
      {field("email", "Email", "email")}
      {field("website", "Website", "url")}
      <div className="sm:col-span-2">
        <Field label={pt ? "Descrição" : "Description"}>
          <Textarea
            aria-label={pt ? "Descrição" : "Description"}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
      </div>
      <Submit busy={busy} error={error} pt={pt} />
    </form>
  );
}
function ActivityForm({
  activity,
  business,
  data,
  onSaved,
}: {
  activity: Activity | null;
  business: Business;
  data: Management;
  onSaved: () => Promise<void>;
}) {
  const { lang } = useLang();
  const pt = lang === "pt";
  const save = useServerFn(saveBusinessActivity);
  const [form, setForm] = useState<ActivityInput>({
    id: activity?.id,
    businessId: business.id,
    titlePt: activity?.title_pt ?? "",
    titleEn: activity?.title_en ?? "",
    descriptionPt: activity?.description_pt ?? "",
    descriptionEn: activity?.description_en ?? "",
    category: activityCategories.find((c) => c === activity?.category) ?? "culture",
    priceMzn: Number(activity?.price_mzn ?? NaN),
    durationHours: Number(activity?.duration_hours ?? NaN),
    capacity: activity?.capacity ?? NaN,
    location: activity?.location ?? "",
    destinationId: activity?.destination_id ?? null,
    active: activity?.active ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const number = (key: "priceMzn" | "durationHours" | "capacity", label: string) => (
    <Field label={label}>
      <Input
        aria-label={label}
        type="number"
        min={key === "priceMzn" ? 0 : key === "capacity" ? 1 : 0.01}
        step={key === "capacity" ? 1 : 0.01}
        required
        value={Number.isNaN(form[key]) ? "" : form[key]}
        onChange={(e) =>
          setForm({ ...form, [key]: e.target.value === "" ? NaN : Number(e.target.value) })
        }
      />
    </Field>
  );
  const categories = {
    beach: ["Praia", "Beach"],
    culture: ["Cultura", "Culture"],
    food: ["Gastronomia", "Food"],
    nature: ["Natureza", "Nature"],
    community: ["Comunidade", "Community"],
    adventure: ["Aventura", "Adventure"],
  };
  return (
    <form
      className="grid sm:grid-cols-2 gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await save({ data: activitySchema.parse(form) });
          await onSaved();
        } catch (err) {
          setError(managementError(err, pt));
        } finally {
          setBusy(false);
        }
      }}
    >
      {(["titlePt", "titleEn"] as const).map((key, i) => (
        <Field key={key} label={`${pt ? "Título" : "Title"} ${i ? "EN" : "PT"}`}>
          <Input
            required
            aria-label={`${pt ? "Título" : "Title"} ${i ? "EN" : "PT"}`}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </Field>
      ))}
      {(["descriptionPt", "descriptionEn"] as const).map((key, i) => (
        <Field key={key} label={`${pt ? "Descrição" : "Description"} ${i ? "EN" : "PT"}`}>
          <Textarea
            required
            aria-label={`${pt ? "Descrição" : "Description"} ${i ? "EN" : "PT"}`}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </Field>
      ))}
      <Field label={pt ? "Categoria" : "Category"}>
        <Options
          label={pt ? "Categoria da atividade" : "Activity category"}
          value={form.category}
          onChange={(category) =>
            setForm({
              ...form,
              category: activityCategories.find((c) => c === category) ?? "culture",
            })
          }
          options={activityCategories.map((c) => ({ value: c, label: categories[c][pt ? 0 : 1] }))}
        />
      </Field>
      {number("priceMzn", pt ? "Preço por pessoa (MZN)" : "Price per person (MZN)")}
      {number("durationHours", pt ? "Duração (horas)" : "Duration (hours)")}
      {number("capacity", pt ? "Capacidade" : "Capacity")}
      <Field label={pt ? "Localização" : "Location"}>
        <Input
          required
          aria-label={pt ? "Localização" : "Location"}
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
      </Field>
      <Field label={pt ? "Destino (opcional)" : "Destination (optional)"}>
        <Options
          label={pt ? "Destino" : "Destination"}
          value={form.destinationId ?? "none"}
          onChange={(v) => setForm({ ...form, destinationId: v === "none" ? null : v })}
          options={[
            { value: "none", label: pt ? "Sem destino associado" : "No linked destination" },
            ...data.destinations
              .filter((d) => d.province_id === business.province_id)
              .map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
      </Field>
      <Field label={pt ? "Ativa" : "Active"}>
        <Switch
          aria-label={pt ? "Ativa" : "Active"}
          checked={form.active}
          onCheckedChange={(active) => setForm({ ...form, active })}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        {pt
          ? "Novas reservas exigem negócio aprovado, atividade ativa e horário disponível."
          : "New bookings require an approved business, an active activity and available schedule."}
      </p>
      <Submit busy={busy} error={error} pt={pt} />
    </form>
  );
}
function AvailabilityForm({
  activity,
  slots,
  reload,
}: {
  activity: Activity;
  slots: Slot[];
  reload: () => Promise<void>;
}) {
  const { lang } = useLang();
  const pt = lang === "pt";
  const t = AVAILABILITY_TXT[lang];
  const save = useServerFn(saveBusinessAvailability);
  const toggleClosure = useServerFn(setSlotAcceptsNewBookings);
  const remove = useServerFn(deleteBusinessAvailability);
  const [confirm, confirmDialog] = useConfirm();
  const blank: AvailabilityInput = {
    experienceId: activity.id,
    dayOfWeek: 1,
    startTime: "",
    endTime: "",
    capacity: NaN,
    active: true,
  };
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Errors of the save form, shown next to its button (row actions show theirs at the top). */
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  /** Row being updated (close/reopen, activate/deactivate, delete). */
  const [working, setWorking] = useState<string | null>(null);
  const formTitle = useRef<HTMLHeadingElement>(null);
  const days = pt
    ? [
        "Domingo",
        "Segunda-feira",
        "Terça-feira",
        "Quarta-feira",
        "Quinta-feira",
        "Sexta-feira",
        "Sábado",
      ]
    : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const slotLabel = (s: Pick<Slot, "day_of_week" | "start_time" | "end_time">) =>
    `${days[s.day_of_week]} · ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}`;
  const editing = form.id ? slots.find((s) => s.id === form.id) : undefined;
  const timeBad = timeOrderError(form.startTime, form.endTime);

  /** Runs a row action with one shared error/loading handling; never shows technical text. */
  const rowAction = async (slot: Slot, action: () => Promise<unknown>, done: string) => {
    setWorking(slot.id);
    setError("");
    setSuccess(false);
    try {
      await action();
      await reload();
      toast.success(done);
      if (form.id === slot.id) setForm(blank);
    } catch (err) {
      setError(managementError(err, pt));
    } finally {
      setWorking(null);
    }
  };
  const openForm = (next: AvailabilityInput) => {
    setSuccess(false);
    setError("");
    setFormError("");
    setForm(next);
    // Keyboard and screen reader users land on the form they just opened.
    requestAnimationFrame(() => formTitle.current?.focus());
  };

  return (
    <div className="space-y-5">
      {confirmDialog}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {slots.length ? (
        <ul
          className="divide-y divide-border border border-border rounded-lg"
          aria-busy={working !== null}
        >
          {slots.map((s) => (
            <li className="px-3 py-2 flex items-center gap-2 flex-wrap" key={s.id}>
              <span className="text-sm flex-1 min-w-[12rem] font-mono tabular-nums">
                {slotLabel(s)} · {t.seats(s.capacity)} · {s.active ? t.active : t.inactive}
                {!s.accepts_new_bookings && (
                  <>
                    {" "}
                    · <strong className="text-destructive">{t.closed}</strong>
                  </>
                )}
                {working === s.id && (
                  <span role="status" className="ml-2 text-muted-foreground">
                    {t.working}
                  </span>
                )}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={working === s.id}
                aria-pressed={form.id === s.id}
                onClick={() =>
                  openForm({
                    id: s.id,
                    experienceId: activity.id,
                    dayOfWeek: s.day_of_week,
                    startTime: s.start_time.slice(0, 5),
                    endTime: s.end_time.slice(0, 5),
                    capacity: s.capacity,
                    active: s.active,
                  })
                }
              >
                <Edit className="size-4" />
                {pt ? "Editar horário" : "Edit schedule"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={working === s.id}
                onClick={() =>
                  void rowAction(
                    s,
                    () =>
                      save({
                        data: availabilitySchema.parse({
                          id: s.id,
                          experienceId: activity.id,
                          dayOfWeek: s.day_of_week,
                          startTime: s.start_time.slice(0, 5),
                          endTime: s.end_time.slice(0, 5),
                          capacity: s.capacity,
                          active: !s.active,
                        }),
                      }),
                    s.active ? t.deactivated : t.activated,
                  )
                }
              >
                {s.active ? t.deactivate : t.activate}
              </Button>
              {s.active && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={working === s.id}
                  onClick={() =>
                    void rowAction(
                      s,
                      () =>
                        toggleClosure({
                          data: {
                            id: s.id,
                            experienceId: activity.id,
                            accepts: !s.accepts_new_bookings,
                          },
                        }),
                      s.accepts_new_bookings
                        ? pt
                          ? "Horário fechado a novas reservas. As reservas existentes ficam intactas."
                          : "Schedule closed to new bookings. Existing bookings are untouched."
                        : pt
                          ? "Horário reaberto a novas reservas."
                          : "Schedule reopened to new bookings.",
                    )
                  }
                >
                  {s.accepts_new_bookings
                    ? pt
                      ? "Fechar a novas reservas"
                      : "Close to new bookings"
                    : pt
                      ? "Reabrir a novas reservas"
                      : "Reopen to new bookings"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                disabled={working === s.id}
                onClick={async () => {
                  const ok = await confirm({
                    title: t.removeTitle,
                    description: t.removeBody(slotLabel(s)),
                    confirmLabel: t.remove,
                    destructive: true,
                  });
                  if (ok)
                    await rowAction(
                      s,
                      () => remove({ data: { id: s.id, experienceId: activity.id } }),
                      t.removed,
                    );
                }}
              >
                <Trash2 className="size-4" />
                {t.remove}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t.empty}</p>
      )}
      <Button size="sm" variant="outline" onClick={() => openForm(blank)}>
        <Plus className="size-4" />
        {t.newTitle}
      </Button>
      <form
        className="grid sm:grid-cols-2 gap-4"
        aria-labelledby="availability-form-title"
        onSubmit={async (e) => {
          e.preventDefault();
          if (timeBad) {
            setFormError(t.errors.TIME_ORDER);
            return;
          }
          setBusy(true);
          setError("");
          setFormError("");
          setSuccess(false);
          try {
            await save({ data: availabilitySchema.parse(form) });
            await reload();
            setForm(blank);
            setSuccess(true);
          } catch (err) {
            setFormError(managementError(err, pt));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
          <h3
            id="availability-form-title"
            ref={formTitle}
            tabIndex={-1}
            className="font-semibold flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            {editing ? t.editTitle(slotLabel(editing)) : t.newTitle}
          </h3>
          {form.id && (
            <Button type="button" size="sm" variant="ghost" onClick={() => openForm(blank)}>
              {t.cancelEdit}
            </Button>
          )}
        </div>
        <Field label={pt ? "Dia da semana" : "Weekday"}>
          <Options
            label={pt ? "Dia da semana" : "Weekday"}
            value={String(form.dayOfWeek)}
            onChange={(v) => setForm({ ...form, dayOfWeek: Number(v) })}
            options={days.map((label, i) => ({ value: String(i), label }))}
          />
        </Field>
        <Field label={pt ? "Lugares por horário" : "Seats per schedule"}>
          <Input
            type="number"
            required
            min={1}
            max={100}
            inputMode="numeric"
            aria-label={pt ? "Lugares por horário" : "Seats per schedule"}
            value={Number.isNaN(form.capacity) ? "" : form.capacity}
            onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
          />
        </Field>
        <Field label={pt ? "Hora inicial" : "Start time"}>
          <Input
            type="time"
            required
            aria-label={pt ? "Hora inicial" : "Start time"}
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          />
        </Field>
        <Field label={pt ? "Hora final" : "End time"}>
          <Input
            required
            type="time"
            aria-label={pt ? "Hora final" : "End time"}
            aria-invalid={timeBad}
            aria-describedby={timeBad ? "availability-time-error" : undefined}
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
          />
          {timeBad && (
            <span id="availability-time-error" className="text-destructive text-xs font-normal">
              {t.errors.TIME_ORDER}
            </span>
          )}
        </Field>
        <Field label={pt ? "Horário ativo" : "Schedule active"}>
          <Switch
            aria-label={pt ? "Horário ativo" : "Schedule active"}
            checked={form.active}
            onCheckedChange={(active) => setForm({ ...form, active })}
          />
        </Field>
        <Submit busy={busy} error={formError} pt={pt} disabled={timeBad} />
        {success && (
          <p role="status" className="sm:col-span-2 text-sm">
            {pt ? "Horário guardado." : "Schedule saved."}
          </p>
        )}
      </form>
    </div>
  );
}
function Submit({
  busy,
  error,
  pt,
  disabled = false,
}: {
  busy: boolean;
  error: string;
  pt: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="sm:col-span-2 space-y-2">
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy || disabled} aria-busy={busy}>
        <Save className="size-4" />
        {busy ? (pt ? "A guardar…" : "Saving…") : pt ? "Guardar" : "Save"}
      </Button>
    </div>
  );
}

/** "Ready to publish" list for the owner's business (rules from content_readiness). */
function OwnerReadiness({
  businessId,
  version,
  onFixBusiness,
  onFixExperience,
}: {
  businessId: string;
  version: number;
  onFixBusiness: () => void;
  onFixExperience: (id: string, missing: ExperienceMissing[]) => void;
}) {
  const { lang } = useLang();
  const t = CONTENT_TXT[lang];
  const q = useQuery({
    queryKey: ["owner-readiness", businessId, version],
    queryFn: () => fetchReadiness(businessId),
  });
  if (q.isLoading) return <p aria-busy="true">{t.loading}</p>;
  if (q.isError || !q.data)
    return (
      <div role="alert" className="space-y-2">
        <p>{t.errLoad}</p>
        <Button variant="outline" onClick={() => void q.refetch()}>
          <RefreshCw className="size-4" />
          {t.retry}
        </Button>
      </div>
    );
  return (
    <ContentChecklist
      readiness={q.data}
      onFixBusiness={onFixBusiness}
      onFixExperience={onFixExperience}
    />
  );
}
