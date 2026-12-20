import { intent } from "@/navigation/intent";
export function redirectSystemPath({ path }: { path: string }) {
  return intent(path);
}
