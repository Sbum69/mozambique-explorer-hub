import { render, fireEvent, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Alert } from "react-native";
import { Context, type State } from "@/state/session";
import { Delete, Login } from "@/screens/Auth";
import { Result, Btn } from "@/components/ui";
import { web } from "@/navigation/links";
import { supabase as db } from "@/integrations/supabase/client";
jest.mock("@/integrations/supabase/client", () => ({
  site: "https://test.invalid",
  supabase: { auth: { signInWithPassword: jest.fn() } },
}));
jest.mock("@/navigation/links", () => ({ web: jest.fn() }));
jest.mock("expo-screen-capture", () => ({ usePreventScreenCapture: jest.fn() }));
jest.mock("lucide-react-native", () => ({ ChevronRight: () => null, ArrowUpRight: () => null }));
jest.mock("expo-image", () => ({ Image: () => null }));
const state: State = {
  lang: "en",
  theme: "system",
  dark: false,
  online: true,
  account: null,
  setLang: jest.fn(),
  setTheme: jest.fn(),
  logout: jest.fn(),
  recheck: jest.fn(),
  reduced: true,
};
const mount = (node: React.ReactNode, s = state) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Context.Provider value={s}>{node}</Context.Provider>
    </QueryClientProvider>,
  );
beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());
test("accessible disabled action cannot submit", async () => {
  const action = jest.fn();
  await mount(<Btn label="Send" disabled on={action} />);
  const btn = screen.getByRole("button", { name: "Send" });
  expect(btn).toBeDisabled();
  await fireEvent.press(btn);
  expect(action).not.toHaveBeenCalled();
});
test("first install registration leaves both switches off", async () => {
  await mount(<Login />);
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByLabelText("Terms and privacy").props.value).toBe(false);
  expect(screen.getByLabelText("Age and permission").props.value).toBe(false);
  expect(screen.getByRole("button", { name: "Register" })).toBeDisabled();
});
test("invalid credentials receive safe feedback only", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  (db.auth.signInWithPassword as jest.Mock).mockResolvedValue({ error: { message: "raw-secret" } });
  await mount(<Login />);
  await fireEvent.changeText(screen.getByLabelText("Email"), "test@example.org");
  await fireEvent.changeText(screen.getByLabelText("Password"), "bad-password");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  expect(alert).toHaveBeenCalled();
  expect(JSON.stringify(alert.mock.calls)).not.toContain("raw-secret");
});
test("offline query offers no active retry or spinner", async () => {
  await mount(<Result q={{ isError: false, isPending: true, refetch: jest.fn() }} />, {
    ...state,
    online: false,
  });
  expect(screen.getByText("Offline.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
});
test("deletion requires explicit confirmation, then opens the real settings flow", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const logout = jest.fn().mockResolvedValue(true);
  await mount(<Delete />, { ...state, logout, account: { id: "user" } as State["account"] });
  await fireEvent.press(screen.getByRole("button", { name: "Delete account" }));
  expect(logout).not.toHaveBeenCalled();
  expect(web).not.toHaveBeenCalled();
  await alert.mock.calls[0][2]?.[1].onPress?.();
  expect(logout).toHaveBeenCalledTimes(1);
  expect(web).toHaveBeenCalledWith("/settings#privacy");
});
test("deletion stops if sign-out fails before the profile is ready", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const logout = jest.fn().mockResolvedValue(false);
  await mount(<Delete />, { ...state, logout, account: null });
  await fireEvent.press(screen.getByRole("button", { name: "Delete account" }));
  await alert.mock.calls[0][2]?.[1].onPress?.();
  expect(logout).toHaveBeenCalledTimes(1);
  expect(web).not.toHaveBeenCalled();
});
