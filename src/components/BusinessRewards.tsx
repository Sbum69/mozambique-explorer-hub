import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, ImagePlus, KeyRound, Pencil, Plus, Ticket, X } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RewardCodesPanel } from "@/components/RewardCodesPanel";
import { RewardImage, RewardPhotoCredit } from "@/components/RewardImage";
import {
  REWARD_KINDS,
  asRewardKind,
  voucherResultText,
  fetchOwnerRewards,
  isRewardRedeemable,
  rewardErrorText,
  rewardSchema,
  saveReward,
  setRewardActive,
  validateVoucher,
  type BusinessReward,
  type VoucherCheck,
} from "@/lib/rewards";
import {
  REWARD_CODES_TXT,
  REWARD_MEDIA_TXT,
  REWARD_OFFER_TXT,
  REWARD_TERMS_TXT,
} from "@/lib/page-texts";
import {
  REWARD_IMAGE_TYPES,
  checkRewardImage,
  removeRewardImage,
  uploadRewardImage,
} from "@/lib/reward-images";
import { formatDay, isPastDay } from "@/lib/maputo-date";
import { newRewardAction } from "@/lib/reward-offer";

const TXT = {
  pt: {
    title: "Recompensas",
    desc: "Recompensas que os turistas podem resgatar com pontos no teu negócio.",
    add: "Nova recompensa",
    edit: "Editar",
    deactivate: "Desativar",
    activate: "Ativar",
    empty: "Ainda não criaste recompensas.",
    loading: "A carregar recompensas…",
    error: "Não foi possível carregar as recompensas.",
    retry: "Tentar novamente",
    notApproved: "Só podes criar recompensas depois de o negócio ser aprovado.",
    active: "Ativa",
    inactive: "Inativa",
    expired: "Expirada",
    soldOut: "Esgotada",
    points: "pontos",
    stock: "Stock",
    unlimited: "ilimitado",
    until: "Válida até",
    formTitleNew: "Nova recompensa",
    formTitleEdit: "Editar recompensa",
    formDesc: "Os pontos são debitados ao turista quando resgata.",
    business: "Negócio",
    titlePt: "Título (PT) *",
    titleEn: "Título (EN)",
    descPt: "Descrição (PT)",
    descEn: "Descrição (EN)",
    cost: "Custo em pontos *",
    stockLabel: "Stock (vazio = ilimitado)",
    validUntil: "Válida até (opcional)",
    activeLabel: "Ativa",
    save: "Guardar",
    saved: "Recompensa guardada.",
    invalid: "Verifica os campos: título PT (mín. 2) e custo inteiro a partir de 1.",
    voucherTitle: "Validar voucher",
    code: "Código",
    validate: "Validar",
  },
  en: {
    title: "Rewards",
    desc: "Rewards tourists can redeem with points at your business.",
    add: "New reward",
    edit: "Edit",
    deactivate: "Deactivate",
    activate: "Activate",
    empty: "You haven't created any rewards yet.",
    loading: "Loading rewards…",
    error: "Could not load rewards.",
    retry: "Try again",
    notApproved: "You can create rewards once the business is approved.",
    active: "Active",
    inactive: "Inactive",
    expired: "Expired",
    soldOut: "Sold out",
    points: "points",
    stock: "Stock",
    unlimited: "unlimited",
    until: "Valid until",
    formTitleNew: "New reward",
    formTitleEdit: "Edit reward",
    formDesc: "Points are debited from the tourist when they redeem.",
    business: "Business",
    titlePt: "Title (PT) *",
    titleEn: "Title (EN)",
    descPt: "Description (PT)",
    descEn: "Description (EN)",
    cost: "Cost in points *",
    stockLabel: "Stock (empty = unlimited)",
    validUntil: "Valid until (optional)",
    activeLabel: "Active",
    save: "Save",
    saved: "Reward saved.",
    invalid: "Check the fields: PT title (min. 2) and a whole cost from 1.",
    voucherTitle: "Validate voucher",
    code: "Code",
    validate: "Validate",
  },
} as const;

interface FormState {
  id?: string;
  businessId: string;
  titlePt: string;
  titleEn: string;
  descriptionPt: string;
  descriptionEn: string;
  costPoints: string;
  stock: string;
  validUntil: string;
  active: boolean;
  /** "" = no type. */
  kind: string;
  /** Saved photo URL (null = none). */
  imageUrl: string | null;
  /** New photo chosen in this form, with its local preview. */
  file: File | null;
  previewUrl: string | null;
  /** The saved photo is to be removed on save. */
  removeImage: boolean;
  /** "The photo is mine or I may use it": required to save with a photo. */
  photoRights: boolean;
}

/** The form will save a photo (a new one, or the saved one kept). */
const hasPhoto = (f: FormState) => !!f.previewUrl || (!!f.imageUrl && !f.removeImage);

const emptyForm = (businessId: string): FormState => ({
  businessId,
  titlePt: "",
  titleEn: "",
  descriptionPt: "",
  descriptionEn: "",
  costPoints: "",
  stock: "",
  validUntil: "",
  active: true,
  kind: "",
  imageUrl: null,
  file: null,
  previewUrl: null,
  removeImage: false,
  photoRights: false,
});

export function BusinessRewards({
  openNew,
  onOpenNewHandled,
}: {
  /** "new" (from /business-dashboard?reward=new) opens the "New reward" form once. */
  openNew?: "new";
  onOpenNewHandled?: () => void;
} = {}) {
  const { authUser } = useAuth();
  const { lang } = useLang();
  const t = TXT[lang];
  const terms = REWARD_TERMS_TXT[lang];
  const media = REWARD_MEDIA_TXT[lang];
  const ct = REWARD_CODES_TXT[lang];
  const qc = useQueryClient();
  const uid = authUser?.id ?? null;
  const q = useQuery({
    queryKey: ["owner-rewards", uid],
    queryFn: () => fetchOwnerRewards(uid as string),
    enabled: !!uid,
  });
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [voucher, setVoucher] = useState<VoucherCheck | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [codesOpen, setCodesOpen] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const approved = (q.data?.businesses ?? []).filter((b) => b.status === "approved");
  const refresh = () => qc.invalidateQueries({ queryKey: ["owner-rewards", uid] });

  // Direct link from the optional reward step: open the form (approved business) or show the
  // section with its "needs approval" message. Handled once, then the link is cleared.
  const firstApprovedId = approved[0]?.id;
  const approvedCount = approved.length;
  const handledNew = useRef(false);
  useEffect(() => {
    if (!q.isSuccess || handledNew.current) return;
    const action = newRewardAction(openNew, approvedCount);
    if (action === "none") return;
    handledNew.current = true;
    document.getElementById("business-rewards")?.scrollIntoView({ block: "start" });
    if (action === "open" && firstApprovedId) setForm(emptyForm(firstApprovedId));
    onOpenNewHandled?.();
  }, [q.isSuccess, openNew, approvedCount, firstApprovedId, onOpenNewHandled]);

  const openEdit = (r: BusinessReward) =>
    setForm({
      id: r.id,
      businessId: r.businessId ?? "",
      titlePt: r.titlePt,
      titleEn: r.titleEn ?? "",
      descriptionPt: r.descriptionPt ?? "",
      descriptionEn: r.descriptionEn ?? "",
      costPoints: String(r.costPoints),
      stock: r.stock === null ? "" : String(r.stock),
      validUntil: r.validUntil ?? "",
      active: r.active,
      kind: r.kind ?? "",
      imageUrl: r.imageUrl,
      file: null,
      previewUrl: null,
      removeImage: false,
      photoRights: false,
    });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (hasPhoto(form) && !form.photoRights) {
      toast.error(media.rightsRequired);
      document.getElementById("rw-photo-rights")?.focus();
      return;
    }
    const parsed = rewardSchema.safeParse({
      businessId: form.businessId,
      titlePt: form.titlePt,
      titleEn: form.titleEn,
      descriptionPt: form.descriptionPt,
      descriptionEn: form.descriptionEn,
      costPoints: Number(form.costPoints),
      stock: form.stock.trim() === "" ? null : Number(form.stock),
      validUntil: form.validUntil || null,
      active: form.active,
      imageUrl: form.removeImage ? null : form.imageUrl,
      kind: asRewardKind(form.kind),
    });
    if (!parsed.success) {
      toast.error(t.invalid);
      return;
    }
    setSaving(true);
    // A new photo is uploaded first; the old file is removed only after the reward is saved.
    let uploaded: string | null = null;
    try {
      if (form.file) {
        setUploading(true);
        try {
          uploaded = await uploadRewardImage(form.businessId, form.file);
        } catch {
          toast.error(media.uploadError);
          return;
        } finally {
          setUploading(false);
        }
      }
      await saveReward({ ...parsed.data, imageUrl: uploaded ?? parsed.data.imageUrl }, form.id);
      if (form.imageUrl && (uploaded || form.removeImage)) await removeRewardImage(form.imageUrl);
      toast.success(t.saved);
      closeForm();
      await refresh();
    } catch (err) {
      if (uploaded) await removeRewardImage(uploaded);
      toast.error(rewardErrorText(err instanceof Error ? err.message : "", lang));
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = (file: File | undefined) => {
    if (!form || !file) return;
    const problem = checkRewardImage(file);
    if (problem) {
      setPhotoError(problem === "type" ? media.wrongType : media.tooBig);
      return;
    }
    setPhotoError(null);
    if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setForm({
      ...form,
      file,
      previewUrl: URL.createObjectURL(file),
      removeImage: false,
      photoRights: false,
    });
  };

  const dropPhoto = () => {
    if (!form) return;
    if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setPhotoError(null);
    setForm({ ...form, file: null, previewUrl: null, removeImage: !!form.imageUrl });
  };

  const closeForm = () => {
    if (form?.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setPhotoError(null);
    setForm(null);
  };

  const toggle = async (r: BusinessReward) => {
    setBusy(r.id);
    try {
      await setRewardActive(r.id, !r.active);
      await refresh();
    } catch (err) {
      toast.error(rewardErrorText(err instanceof Error ? err.message : "", lang));
    } finally {
      setBusy(null);
    }
  };

  const check = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    setVoucher(null);
    try {
      setVoucher(await validateVoucher(code));
    } catch (err) {
      toast.error(rewardErrorText(err instanceof Error ? err.message : "", lang));
    } finally {
      setChecking(false);
    }
  };

  return (
    <section id="business-rewards" className="space-y-6 scroll-mt-24">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3" data-guide="biz-rewards">
          <div>
            <p className="eyebrow text-muted-foreground">
              {lang === "pt" ? "Recompensas · pontos" : "Rewards · points"}
            </p>
            <h2 className="text-xl flex items-center gap-2">
              <Gift className="size-5" aria-hidden="true" />
              {t.title}
            </h2>
            <p className="text-sm text-muted-foreground">{t.desc}</p>
          </div>
          <Button
            size="sm"
            disabled={!approved.length}
            onClick={() => setForm(emptyForm(approved[0]?.id ?? ""))}
          >
            <Plus className="size-4" />
            {t.add}
          </Button>
        </div>
        {q.data && !approved.length && (
          <p className="text-sm text-muted-foreground">{t.notApproved}</p>
        )}
        {q.isPending ? (
          <p aria-busy="true" className="text-sm">
            {t.loading}
          </p>
        ) : q.isError ? (
          <div role="alert" className="text-sm">
            <p>{t.error}</p>
            <Button variant="outline" size="sm" onClick={() => void q.refetch()}>
              {t.retry}
            </Button>
          </div>
        ) : !q.data?.rewards.length ? (
          <p className="text-sm text-muted-foreground">{t.empty}</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {q.data.rewards.map((r) => {
              const redeemable = isRewardRedeemable(r);
              const expired = isPastDay(r.validUntil);
              const state = expired
                ? terms.expired
                : !r.active
                  ? t.inactive
                  : r.stock !== null && r.stock <= 0
                    ? t.soldOut
                    : !redeemable
                      ? t.expired
                      : t.active;
              return (
                <li key={r.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <RewardImage
                      url={r.imageUrl}
                      alt={(lang === "en" && r.titleEn) || r.titlePt}
                      className="size-14 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-medium break-words">
                        {(lang === "en" && r.titleEn) || r.titlePt}
                        {r.kind && (
                          <Badge variant="outline" className="ml-2 align-middle">
                            {media.kinds[r.kind]}
                          </Badge>
                        )}
                      </p>
                      {r.imageUrl && r.businessName && (
                        <RewardPhotoCredit business={r.businessName} inline />
                      )}
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono tabular-nums">{r.costPoints}</span> {t.points} ·{" "}
                        {t.stock}: {r.stock ?? t.unlimited}
                        {" · "}
                        {r.validUntil
                          ? expired
                            ? terms.expiredOn(formatDay(r.validUntil, lang))
                            : terms.validUntil(formatDay(r.validUntil, lang))
                          : terms.noDeadline}
                        {r.businessName ? ` · ${r.businessName}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        redeemable
                          ? "border-transparent bg-warning text-warning-foreground"
                          : expired
                            ? "border-destructive text-destructive"
                            : "border-border text-muted-foreground"
                      }
                    >
                      {state}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>
                      <Pencil className="size-4" />
                      {t.edit}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === r.id}
                      onClick={() => void toggle(r)}
                    >
                      {r.active ? t.deactivate : t.activate}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      aria-expanded={codesOpen === r.id}
                      aria-controls={`codes-panel-${r.id}`}
                      onClick={() => setCodesOpen(codesOpen === r.id ? null : r.id)}
                    >
                      <KeyRound className="size-4" aria-hidden="true" />
                      {codesOpen === r.id ? ct.hide : ct.title}
                    </Button>
                  </div>
                  {codesOpen === r.id && (
                    <div id={`codes-panel-${r.id}`} className="w-full">
                      <RewardCodesPanel rewardId={r.id} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form onSubmit={check} className="space-y-2 bg-card border border-border rounded-lg p-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Ticket className="size-4" />
          {t.voucherTitle}
        </h3>
        <p className="text-sm text-muted-foreground">{ct.voucherDesc}</p>
        <div className="flex flex-wrap gap-2">
          <Input
            aria-label={t.code}
            placeholder={ct.voucherPlaceholder}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="max-w-xs uppercase"
          />
          <Button type="submit" disabled={checking || !code.trim()}>
            {t.validate}
          </Button>
        </div>
        {voucher && (
          <p
            role="status"
            className={`text-sm ${voucher.status === "validated" ? "text-primary" : "text-destructive"}`}
          >
            {voucherResultText(voucher, lang).text}{" "}
            <strong>{lang === "en" ? voucher.title_en : voucher.title_pt}</strong> ·{" "}
            {voucher.cost_points} {t.points}
          </p>
        )}
      </form>

      <Dialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open && !saving) closeForm();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? t.formTitleEdit : t.formTitleNew}</DialogTitle>
            <DialogDescription>
              {t.formDesc} {REWARD_OFFER_TXT[lang].delivery}
            </DialogDescription>
          </DialogHeader>
          {form && (
            <form onSubmit={submit} className="grid gap-3">
              {!form.id && approved.length > 1 && (
                <div className="grid gap-1">
                  <Label htmlFor="rw-business">{t.business}</Label>
                  <select
                    id="rw-business"
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    value={form.businessId}
                    onChange={(e) => setForm({ ...form, businessId: e.target.value })}
                  >
                    {approved.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid gap-1">
                <Label htmlFor="rw-tpt">{t.titlePt}</Label>
                <Input
                  id="rw-tpt"
                  value={form.titlePt}
                  onChange={(e) => setForm({ ...form, titlePt: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rw-ten">{t.titleEn}</Label>
                <Input
                  id="rw-ten"
                  value={form.titleEn}
                  onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rw-dpt">{t.descPt}</Label>
                <Textarea
                  id="rw-dpt"
                  rows={2}
                  value={form.descriptionPt}
                  onChange={(e) => setForm({ ...form, descriptionPt: e.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rw-den">{t.descEn}</Label>
                <Textarea
                  id="rw-den"
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rw-kind">{media.kind}</Label>
                <select
                  id="rw-kind"
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value })}
                >
                  <option value="">{media.kindNone}</option>
                  {REWARD_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {media.kinds[k]}
                    </option>
                  ))}
                </select>
              </div>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">{media.photo}</legend>
                <div className="flex flex-wrap items-center gap-3">
                  <RewardImage
                    url={form.previewUrl ?? (form.removeImage ? null : form.imageUrl)}
                    alt={media.preview}
                    className="size-20 shrink-0"
                  />
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={photoRef}
                      type="file"
                      accept={REWARD_IMAGE_TYPES.join(",")}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                      onChange={(e) => {
                        pickPhoto(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      aria-describedby="rw-photo-help"
                      disabled={saving}
                      onClick={() => photoRef.current?.click()}
                    >
                      <ImagePlus className="size-4" aria-hidden="true" />
                      {form.previewUrl || (form.imageUrl && !form.removeImage)
                        ? media.replace
                        : media.choose}
                    </Button>
                    {(form.previewUrl || (form.imageUrl && !form.removeImage)) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        disabled={saving}
                        onClick={dropPhoto}
                      >
                        <X className="size-4" aria-hidden="true" />
                        {media.remove}
                      </Button>
                    )}
                  </div>
                </div>
                <p id="rw-photo-help" className="text-xs text-muted-foreground">
                  {media.photoHelp}
                </p>
                {photoError && (
                  <p role="alert" className="text-sm text-destructive">
                    {photoError}
                  </p>
                )}
                {hasPhoto(form) && (
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      id="rw-photo-rights"
                      type="checkbox"
                      className="mt-0.5"
                      required
                      checked={form.photoRights}
                      onChange={(e) => setForm({ ...form, photoRights: e.target.checked })}
                    />
                    <span>{media.rightsConfirm} *</span>
                  </label>
                )}
              </fieldset>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="grid gap-1">
                  <Label htmlFor="rw-cost">{t.cost}</Label>
                  <Input
                    id="rw-cost"
                    type="number"
                    min={1}
                    max={100000}
                    step={1}
                    aria-describedby="rw-cost-help"
                    value={form.costPoints}
                    onChange={(e) => setForm({ ...form, costPoints: e.target.value })}
                    required
                  />
                  <p id="rw-cost-help" className="text-xs text-muted-foreground">
                    {terms.costHelp}
                  </p>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="rw-stock">{t.stockLabel}</Label>
                  <Input
                    id="rw-stock"
                    type="number"
                    min={0}
                    max={100000}
                    step={1}
                    aria-describedby="rw-stock-help"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  />
                  <p id="rw-stock-help" className="text-xs text-muted-foreground">
                    {terms.stockHelp}
                  </p>
                </div>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rw-until">{t.validUntil}</Label>
                <Input
                  id="rw-until"
                  type="date"
                  aria-describedby="rw-until-help"
                  value={form.validUntil}
                  onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                />
                <p id="rw-until-help" className="text-xs text-muted-foreground">
                  {terms.deadlineNotice}
                  {!form.id && !form.validUntil && <> {terms.deadlineSuggest}</>}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                {t.activeLabel}
              </label>
              <Button type="submit" disabled={saving} aria-busy={saving}>
                {uploading ? media.uploading : t.save}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
