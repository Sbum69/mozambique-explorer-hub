import { z } from "zod";

import { notReadyCodes } from "@/lib/content";
import { AVAILABILITY_TXT, CONTENT_TXT } from "@/lib/page-texts";

const text = z.string().trim().min(1).max(500);
export const profileSchema = z.object({
  id: z.string().uuid(),
  name: text,
  description: z.string().trim().max(5000),
  categoryCode: text,
  provinceId: z.string().uuid(),
  address: text,
  phone: z.string().trim().max(80),
  email: z.union([z.literal(""), z.string().max(254).email()]),
  website: z.union([
    z.literal(""),
    z
      .string()
      .max(2000)
      .url()
      .refine((v) => /^https?:\/\//.test(v)),
  ]),
});
export const activityCategories = [
  "beach",
  "culture",
  "food",
  "nature",
  "community",
  "adventure",
] as const;
export const activitySchema = z.object({
  id: z.string().uuid().optional(),
  businessId: z.string().uuid(),
  titlePt: text,
  titleEn: text,
  descriptionPt: z.string().trim().min(1).max(5000),
  descriptionEn: z.string().trim().min(1).max(5000),
  category: z.enum(activityCategories),
  priceMzn: z.number().finite().min(0).max(100_000_000),
  durationHours: z.number().finite().positive().max(720),
  capacity: z.number().int().min(1).max(100),
  location: text,
  destinationId: z.string().uuid().nullable(),
  active: z.boolean(),
});
export const availabilitySchema = z
  .object({
    id: z.string().uuid().optional(),
    experienceId: z.string().uuid(),
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    capacity: z.number().int().min(1).max(100),
    active: z.boolean(),
  })
  .refine((v) => v.endTime > v.startTime, { message: "TIME_ORDER", path: ["endTime"] });
/** setSlotAcceptsNewBookings: ids are UUIDs (bounded size), the flag a boolean. */
export const slotAcceptsSchema = z.object({
  id: z.string().uuid(),
  experienceId: z.string().uuid(),
  accepts: z.boolean(),
});
/** deleteBusinessAvailability: the schedule and the activity it belongs to (ownership check). */
export const slotDeleteSchema = z.object({
  id: z.string().uuid(),
  experienceId: z.string().uuid(),
});
export type AvailabilityErrorCode = keyof (typeof AVAILABILITY_TXT)["pt"]["errors"];

/** The guard codes raised by availability_integrity_guard (0023) and the server functions. */
export function availabilityErrorCode(message: string): AvailabilityErrorCode | null {
  if (/EXISTING_BOOKINGS/.test(message)) return "EXISTING_BOOKINGS";
  if (/CAPACITY_BELOW_BOOKED/.test(message)) return "CAPACITY_BELOW_BOOKED";
  if (/OVERLAPPING_AVAILABILITY|unique_slot/.test(message)) return "OVERLAPPING_AVAILABILITY";
  if (/NOT_OWNED/.test(message)) return "NOT_OWNED";
  if (/TIME_ORDER/.test(message)) return "TIME_ORDER";
  return null;
}

/** Client check before saving: end after start (HH:MM compares as text). Both empty = not yet. */
export function timeOrderError(start: string, end: string): boolean {
  return !!start && !!end && end <= start;
}

export type ProfileInput = z.infer<typeof profileSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;

export function managementError(error: unknown, pt: boolean) {
  const message = error instanceof Error ? error.message : "";
  const notReady = notReadyCodes(message);
  if (notReady.length) {
    const t = CONTENT_TXT[pt ? "pt" : "en"];
    return `${t.notReadyError} ${notReady.map((c) => t.missing[c]).join(", ")}`;
  }
  if (/PROVINCE_HAS_ACTIVITIES/.test(message))
    return pt
      ? "Este negócio já tem atividades. A mudança de província precisa de revisão para preservar os destinos associados."
      : "This business already has activities. Province changes need review to preserve linked destinations.";
  const slotCode = availabilityErrorCode(message);
  if (slotCode) return AVAILABILITY_TXT[pt ? "pt" : "en"].errors[slotCode];
  if (/OVERLAPPING|duplicate key/.test(message))
    return pt
      ? "Este horário coincide com outro existente."
      : "This schedule overlaps an existing one.";
  if (/FORBIDDEN/.test(message))
    return pt
      ? "Não tens autorização para esta alteração."
      : "You are not authorized to make this change.";
  if (error instanceof z.ZodError)
    return pt
      ? "Verifica os campos obrigatórios, contactos e valores numéricos."
      : "Check required fields, contact details and numeric values.";
  return pt ? "Não foi possível guardar. Tenta novamente." : "Could not save. Please try again.";
}
