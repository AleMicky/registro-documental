import {
  File,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  type LucideIcon,
} from "lucide-react";

export interface FileTypeVisual {
  icon: LucideIcon;
  extLabel: string;
  containerClass: string;
}

export function getFileTypeVisual(
  fileName?: string | null,
  mimeType?: string | null,
): FileTypeVisual {
  const mime = (mimeType ?? "").toLowerCase();
  const ext = (fileName?.split(".").pop() ?? "").toLowerCase();

  if (mime.includes("pdf") || ext === "pdf") {
    return {
      icon: FileText,
      extLabel: "PDF",
      containerClass:
        "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-400",
    };
  }

  if (
    mime.startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp", "gif", "svg", "bmp", "tif", "tiff"].includes(
      ext,
    )
  ) {
    return {
      icon: FileImage,
      extLabel: ext ? ext.toUpperCase() : "IMG",
      containerClass:
        "border-violet-500/25 bg-violet-500/10 text-violet-600 dark:border-violet-400/25 dark:bg-violet-400/10 dark:text-violet-400",
    };
  }

  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime.includes("csv") ||
    ["xls", "xlsx", "ods", "csv"].includes(ext)
  ) {
    return {
      icon: FileSpreadsheet,
      extLabel: ext ? ext.toUpperCase() : "XLS",
      containerClass:
        "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-400",
    };
  }

  if (
    mime.includes("word") ||
    mime.includes("officedocument.wordprocessingml") ||
    mime.includes("opendocument.text") ||
    ["doc", "docx", "odt", "rtf"].includes(ext)
  ) {
    return {
      icon: FileText,
      extLabel: ext ? ext.toUpperCase() : "DOC",
      containerClass:
        "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-400",
    };
  }

  if (
    mime.includes("zip") ||
    mime.includes("rar") ||
    mime.includes("7z") ||
    mime.includes("compressed") ||
    ["zip", "rar", "7z", "tar", "gz"].includes(ext)
  ) {
    return {
      icon: FileArchive,
      extLabel: ext ? ext.toUpperCase() : "ZIP",
      containerClass:
        "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-400",
    };
  }

  if (
    mime.includes("json") ||
    mime.includes("xml") ||
    mime.includes("html") ||
    ["json", "xml", "html", "md", "txt"].includes(ext)
  ) {
    return {
      icon: FileCode2,
      extLabel: ext ? ext.toUpperCase() : "TXT",
      containerClass:
        "border-slate-500/25 bg-slate-500/10 text-slate-600 dark:border-slate-400/25 dark:bg-slate-400/10 dark:text-slate-300",
    };
  }

  return {
    icon: File,
    extLabel: ext && ext.length <= 5 ? ext.toUpperCase() : "FILE",
    containerClass:
      "border-border/70 bg-muted/50 text-muted-foreground",
  };
}
