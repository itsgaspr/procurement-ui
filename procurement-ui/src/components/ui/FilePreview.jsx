import { fileUrl } from "../../config/api";

export default function FilePreview({ url, mimeType, name, className = "" }) {
  const src = fileUrl(url);
  if (!src) return null;

  const isPdf = mimeType === "application/pdf" || name?.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    return (
      <iframe
        title={name || "PDF"}
        src={src}
        className={`h-64 w-full rounded-lg border border-slate-200 bg-white ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={name || "Pré-visualização"}
      className={`max-h-64 rounded-lg border border-slate-200 object-contain ${className}`}
    />
  );
}
