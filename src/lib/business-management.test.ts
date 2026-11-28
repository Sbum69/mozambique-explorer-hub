import { describe, expect, test } from "vitest";
import {
  activitySchema,
  availabilityErrorCode,
  availabilitySchema,
  managementError,
  profileSchema,
  slotAcceptsSchema,
  slotDeleteSchema,
  timeOrderError,
} from "./business-management";
import { AVAILABILITY_TXT } from "./texts/availability";
const id = "11111111-1111-4111-8111-111111111111";
const activity = {
  businessId: id,
  titlePt: "Teste",
  titleEn: "Test",
  descriptionPt: "Teste isolado",
  descriptionEn: "Isolated test",
  category: "culture",
  priceMzn: 250,
  durationHours: 2,
  capacity: 10,
  location: "Test",
  destinationId: null,
  active: false,
};
describe("8E.2 management rules", () => {
  test("commercial activity remains associated with the supplied valid business", () =>
    expect(activitySchema.parse(activity).businessId).toBe(id));
  test("price cannot be negative", () =>
    expect(activitySchema.safeParse({ ...activity, priceMzn: -1 }).success).toBe(false));
  test("duration must be positive", () =>
    expect(activitySchema.safeParse({ ...activity, durationHours: 0 }).success).toBe(false));
  test("capacity must be a positive integer", () =>
    expect(activitySchema.safeParse({ ...activity, capacity: 1.5 }).success).toBe(false));
  test("both language titles are required", () =>
    expect(activitySchema.safeParse({ ...activity, titleEn: "" }).success).toBe(false));
  test("availability uses existing weekday model 0 through 6", () =>
    expect(
      availabilitySchema.safeParse({
        experienceId: id,
        dayOfWeek: 7,
        startTime: "09:00",
        endTime: "10:00",
        capacity: 5,
        active: true,
      }).success,
    ).toBe(false));
  test("end time must follow start time", () =>
    expect(
      availabilitySchema.safeParse({
        experienceId: id,
        dayOfWeek: 1,
        startTime: "10:00",
        endTime: "09:00",
        capacity: 5,
        active: true,
      }).success,
    ).toBe(false));
  test("profile does not accept approval fields", () => {
    const parsed = profileSchema.parse({
      id,
      name: "Test",
      description: "Test",
      categoryCode: "test",
      provinceId: id,
      address: "Test",
      phone: "",
      email: "",
      website: "",
      status: "approved",
      verified: true,
    });
    expect("status" in parsed).toBe(false);
    expect("verified" in parsed).toBe(false);
  });
});

describe("size limits on server function input (zod 4)", () => {
  const profile = {
    id,
    name: "Negócio",
    description: "",
    categoryCode: "tour",
    provinceId: id,
    address: "Rua",
    phone: "",
    email: "",
    website: "",
  };
  test("oversized email, website and texts are rejected", () => {
    expect(profileSchema.safeParse(profile).success).toBe(true);
    const long = "a".repeat(300);
    expect(profileSchema.safeParse({ ...profile, email: `${long}@x.mz` }).success).toBe(false);
    expect(
      profileSchema.safeParse({ ...profile, website: `https://x.mz/${"a".repeat(2100)}` }).success,
    ).toBe(false);
    expect(profileSchema.safeParse({ ...profile, name: "a".repeat(501) }).success).toBe(false);
    expect(activitySchema.safeParse({ ...activity, descriptionPt: "a".repeat(5001) }).success).toBe(
      false,
    );
  });
  test("numbers have a ceiling", () => {
    expect(activitySchema.safeParse({ ...activity, priceMzn: 1e12 }).success).toBe(false);
    expect(activitySchema.safeParse({ ...activity, durationHours: 10_000 }).success).toBe(false);
  });
  test("slot toggle takes only UUIDs and a boolean", () => {
    expect(slotAcceptsSchema.safeParse({ id, experienceId: id, accepts: true }).success).toBe(true);
    expect(
      slotAcceptsSchema.safeParse({ id: "x".repeat(10_000), experienceId: id, accepts: true })
        .success,
    ).toBe(false);
    expect(slotAcceptsSchema.safeParse({ id, experienceId: id, accepts: "yes" }).success).toBe(
      false,
    );
  });
});

describe("availability: errors, client checks and delete", () => {
  const codes = [
    "EXISTING_BOOKINGS",
    "CAPACITY_BELOW_BOOKED",
    "OVERLAPPING_AVAILABILITY",
    "NOT_OWNED",
  ] as const;

  test("each guard code gets its own PT and EN message, never the technical text", () => {
    const seen = new Set<string>();
    for (const code of codes) {
      // As the database / server function raise them (plpgsql RAISE, thrown Error).
      const err = new Error(`${code}`);
      const pt = managementError(err, true);
      const en = managementError(err, false);
      expect(availabilityErrorCode(err.message)).toBe(code);
      expect(pt).toBe(AVAILABILITY_TXT.pt.errors[code]);
      expect(en).toBe(AVAILABILITY_TXT.en.errors[code]);
      expect(pt).not.toContain(code);
      expect(en).not.toContain(code);
      seen.add(pt);
    }
    expect(seen.size).toBe(codes.length);
  });

  test("a deleted schedule with future bookings explains why and what to do instead", () => {
    expect(managementError(new Error("EXISTING_BOOKINGS"), true)).toMatch(
      /reservas futuras.*fechá-lo a novas reservas/,
    );
  });

  test("time order error from the schema maps to the clear message", () => {
    const r = availabilitySchema.safeParse({
      experienceId: id,
      dayOfWeek: 1,
      startTime: "10:00",
      endTime: "10:00",
      capacity: 5,
      active: true,
    });
    expect(r.success).toBe(false);
    expect(managementError(r.error, false)).toBe(AVAILABILITY_TXT.en.errors.TIME_ORDER);
  });

  test("client check: end must be after start; empty fields are not an error yet", () => {
    expect(timeOrderError("09:00", "10:00")).toBe(false);
    expect(timeOrderError("10:00", "10:00")).toBe(true);
    expect(timeOrderError("18:00", "08:30")).toBe(true);
    expect(timeOrderError("09:00", "")).toBe(false);
  });

  test("delete takes only the schedule and activity UUIDs", () => {
    expect(slotDeleteSchema.safeParse({ id, experienceId: id }).success).toBe(true);
    expect(slotDeleteSchema.safeParse({ id: "1", experienceId: id }).success).toBe(false);
  });
});
