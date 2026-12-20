import { signUp, inspectAccount, accept } from "@/services/account";
import { supabase as db } from "@/integrations/supabase/client";
import { cancelMyBooking } from "@/lib/bookings";
import { redeemReward } from "@/lib/games";
import { LEGAL_VERSIONS } from "@/lib/legal/versions";
jest.mock("@/integrations/supabase/client", () => ({
  site: "https://test.invalid",
  supabase: {
    auth: {
      getUser: jest.fn(),
      signUp: jest.fn(),
      mfa: { getAuthenticatorAssuranceLevel: jest.fn(), listFactors: jest.fn() },
    },
    from: jest.fn(),
    rpc: jest.fn(),
  },
}));
beforeEach(() => jest.clearAllMocks());
test("no auth call before age and consent", async () => {
  await expect(
    signUp("Name", "name", "test@example.org", "12345678", false, true),
  ).rejects.toThrow();
  expect(db.auth.signUp).not.toHaveBeenCalled();
});
test("confirmation through the existing callback with matching versions", async () => {
  (db.auth.signUp as jest.Mock).mockResolvedValue({ data: { session: null }, error: null });
  expect(await signUp("Name", "Name", "test@example.org", "12345678", true, true)).toBe(true);
  expect(db.auth.signUp).toHaveBeenCalledWith(
    expect.objectContaining({
      options: {
        emailRedirectTo: "https://test.invalid/auth/callback",
        data: {
          display_name: "Name",
          username: "name",
          terms_version: LEGAL_VERSIONS.terms,
          privacy_version: LEGAL_VERSIONS.privacy,
        },
      },
    }),
  );
});
test("expired or switched identity blocks all profile reads", async () => {
  for (const id of ["other", null]) {
    (db.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: id ? { id } : null },
      error: null,
    });
    await expect(inspectAccount("user")).rejects.toThrow();
  }
  expect(db.from).not.toHaveBeenCalled();
});
test("password-only session with TOTP never reaches protected reads", async () => {
  (db.auth.getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "user" } } });
  (db.auth.mfa.getAuthenticatorAssuranceLevel as jest.Mock).mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal2" },
  });
  (db.auth.mfa.listFactors as jest.Mock).mockResolvedValue({
    data: { totp: [{ id: "one", status: "verified" }] },
  });
  expect(await inspectAccount("user")).toEqual({ gate: "challenge", factor: { id: "one" } });
  expect(db.from).not.toHaveBeenCalled();
});
test("legal acceptance fails closed", async () => {
  (db.rpc as jest.Mock).mockResolvedValue({ error: { message: "sensitive" } });
  await expect(accept()).rejects.toThrow("refused");
});
test("cancel uses the customer RPC and propagates refusal", async () => {
  (db.rpc as jest.Mock).mockResolvedValue({ error: { message: "denied" } });
  await expect(cancelMyBooking("row")).rejects.toThrow();
  expect(db.rpc).toHaveBeenCalledWith("cancel_my_booking", { _booking_id: "row" });
});
test("reward idempotency key is forwarded unchanged", async () => {
  (db.rpc as jest.Mock).mockResolvedValue({
    data: { redemption_id: "r", code: "x", duplicate: true },
  });
  expect((await redeemReward("gift", "same")).duplicate).toBe(true);
  expect(db.rpc).toHaveBeenCalledWith("redeem_reward", { _reward_id: "gift", _request_id: "same" });
});
