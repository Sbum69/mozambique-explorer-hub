import { useState } from "react";
import { FileDown, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { SUPPORT_EMAIL } from "@/lib/app-info";
import { getAppBaseUrl } from "@/lib/app-url";
import { saveFileInApp } from "@/lib/native";
import { fetchMyBookings } from "@/lib/bookings";
import { ROUTE_PDF_TXT } from "@/lib/page-texts";
import { buildRoutePdfData } from "@/lib/route-pdf-data";
import type { ItineraryRoute } from "@/lib/routes";

type Action = "download" | "share";

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * "Exportar roteiro" on a saved itinerary: builds the PDF in the browser from the route's real
 * data and the user's own bookings. jsPDF is loaded only here, on click (dynamic import).
 */
export function RouteExportButton({ route }: { route: ItineraryRoute }) {
  const { lang } = useLang();
  const { isGuest } = useAuth();
  const t = ROUTE_PDF_TXT[lang];
  const [busy, setBusy] = useState<Action | null>(null);

  const run = async (action: Action) => {
    if (busy) return;
    setBusy(action);
    try {
      const bookings = isGuest ? [] : await fetchMyBookings();
      const data = buildRoutePdfData(route, {
        lang,
        bookings,
        baseUrl: getAppBaseUrl(),
        supportEmail: SUPPORT_EMAIL,
      });
      const { renderRoutePdf } = await import("@/lib/route-pdf");
      const blob = await renderRoutePdf(data);
      // In the app both buttons hand the PDF to the share sheet, to keep it on the phone (offline).
      if (await saveFileInApp(blob, data.fileName, data.cover.title)) return;
      if (action === "share") {
        const file = new File([blob], data.fileName, { type: "application/pdf" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: data.cover.title });
          } catch (e) {
            // The user closed the share sheet: nothing to report.
            if ((e as Error).name !== "AbortError") throw e;
          }
          return;
        }
        download(blob, data.fileName);
        toast.info(t.shareFallback);
        return;
      }
      download(blob, data.fileName);
      toast.success(t.done);
    } catch (e) {
      console.error("[route-pdf]", e);
      toast.error(t.error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="mb-2 rounded-sm border border-border px-3 py-2"
      role="group"
      aria-label={t.export}
    >
      <p className="eyebrow text-muted-foreground flex items-center gap-2">
        <FileDown className="h-4 w-4" aria-hidden="true" /> {t.export}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void run("download")}>
          {busy === "download" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="h-4 w-4" aria-hidden="true" />
          )}
          {t.download}
        </Button>
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void run("share")}>
          {busy === "share" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Share2 className="h-4 w-4" aria-hidden="true" />
          )}
          {t.share}
        </Button>
      </div>
      {busy && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          {t.preparing}
        </p>
      )}
    </div>
  );
}
