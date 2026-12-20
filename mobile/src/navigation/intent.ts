import { uuid, slug } from "@/utils/guards";
export function intent(path: string) {
  if (path.length > 256 || /[\\%?#@\s]/.test(path)) return "/";
  const relative = path.replace(/^rovumago(?:-dev)?:\/{2,3}/, "/");
  if (
    [
      "/",
      "/plans",
      "/people",
      "/me",
      "/bookings",
      "/rewards",
      "/inbox",
      "/settings",
      "/map",
      "/impact",
    ].includes(relative)
  )
    return relative;
  const m = relative.match(/^\/(place|experience|community|route|business|post)\/([a-z0-9-]+)$/i);
  if (!m || !(m[1] === "place" ? slug : uuid).safeParse(m[2]).success) return "/";
  return "/item?kind=" + m[1] + "&id=" + m[2];
}
