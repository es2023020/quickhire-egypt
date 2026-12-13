import { useCallback, useEffect, useRef, useState } from "react";
import { X, Download, FileText, Loader2 } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";

type Props = {
  open: boolean;
  onClose: () => void;
  /** A signed URL, or a data: URL for a CV stored inline. */
  source: string | null;
  fileName: string;
  onDownload: () => void;
};

function isPdf(source: string) {
  return source.startsWith("data:application/pdf") || /\.pdf(\?|$)/i.test(source);
}

/**
 * Reads the CV on the page instead of sending the reader to another tab.
 * The first page is drawn as soon as it is parsed, and the next page is drawn
 * only when the reader scrolls near the bottom, so a slow connection gets
 * something to look at early and never waits for the whole file.
 */
export function CvPreviewDialog({ open, onClose, source, fileName, onDownload }: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState(1);
  const [renderedUpTo, setRenderedUpTo] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [notPdf, setNotPdf] = useState(false);

  useEffect(() => {
    if (!open || !source) return;
    let cancelled = false;
    setStatus("loading");
    setNotPdf(false);
    setPages(1);
    setRenderedUpTo(0);

    (async () => {
      try {
        if (!isPdf(source)) {
          setNotPdf(true);
          setStatus("ready");
          return;
        }
        const pdfjs = await import("pdfjs-dist");
        const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

        const task = source.startsWith("data:")
          ? pdfjs.getDocument({ data: base64ToBytes(source) })
          : pdfjs.getDocument({ url: source, withCredentials: false });
        const doc = await task.promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        docRef.current = doc;
        setPages(doc.numPages);
        setRenderedUpTo(1);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      docRef.current?.destroy();
      docRef.current = null;
    };
  }, [open, source]);

  const renderPage = useCallback(async (pageNumber: number, canvas: HTMLCanvasElement | null) => {
    const doc = docRef.current;
    if (!doc || !canvas) return;
    const page = await doc.getPage(pageNumber);
    const containerWidth = Math.min(canvas.parentElement?.clientWidth || 720, 900);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.max(0.5, containerWidth / base.width);
    const viewport = page.getViewport({ scale });
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewport.width * ratio);
    canvas.height = Math.floor(viewport.height * ratio);
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    await page.render({ canvasContext: context, viewport }).promise;
  }, []);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el || status !== "ready" || notPdf) return;
    if (el.scrollTop + el.clientHeight > el.scrollHeight - 320) {
      setRenderedUpTo((n) => Math.min(pages, n + 1));
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`CV preview for ${fileName}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-surface-1 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="size-4 shrink-0 text-primary" />
          <span className="truncate text-sm font-semibold text-white">{fileName}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface-2 px-3 py-2 text-xs font-bold text-white hover:bg-surface-3 cursor-pointer"
          >
            <Download className="size-3.5" /> Download
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="grid size-9 place-items-center rounded-xl border border-white/15 bg-surface-2 text-zinc-300 hover:text-white cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-auto px-3 py-4">
        {status === "loading" && (
          <div className="flex h-full items-center justify-center gap-2 text-sm text-zinc-300">
            <Loader2 className="size-4 animate-spin" /> Opening the CV…
          </div>
        )}

        {status === "error" && (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-surface-1 p-6 text-center">
            <p className="text-sm text-zinc-200">This CV could not be opened here.</p>
            <p className="mt-1 text-xs text-muted-foreground">Download it to read it in Word or your PDF app.</p>
            <button
              type="button"
              onClick={onDownload}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black cursor-pointer"
            >
              <Download className="size-3.5" /> Download
            </button>
          </div>
        )}

        {status === "ready" && notPdf && (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-surface-1 p-6 text-center">
            <p className="text-sm text-zinc-200">This CV is a Word document, so it cannot be shown here.</p>
            <p className="mt-1 text-xs text-muted-foreground">Download it and it opens in Word or Google Docs.</p>
            <button
              type="button"
              onClick={onDownload}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black cursor-pointer"
            >
              <Download className="size-3.5" /> Download the CV
            </button>
          </div>
        )}

        {status === "ready" && !notPdf && (
          <div className="mx-auto flex max-w-3xl flex-col gap-3">
            {Array.from({ length: Math.max(1, renderedUpTo) }).map((_, i) => (
              <canvas
                key={i}
                ref={(el) => {
                  if (el && el.dataset.done !== "1") {
                    el.dataset.done = "1";
                    renderPage(i + 1, el);
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-white shadow-lg"
              />
            ))}
            {renderedUpTo < pages && (
              <button
                type="button"
                onClick={() => setRenderedUpTo((n) => Math.min(pages, n + 1))}
                className="mx-auto rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Page {renderedUpTo + 1} of {pages} — show it
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function base64ToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
