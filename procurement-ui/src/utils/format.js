export function formatarMoeda(valor, moeda = "MZN") {
  if (moeda === "MZN") {
    return new Intl.NumberFormat("pt-MZ", { style: "currency", currency: "MZN" }).format(valor || 0);
  }
  return `${Number(valor || 0).toLocaleString("pt-MZ", { minimumFractionDigits: 2 })} ${moeda}`;
}

export function formatarData(dataStr) {
  if (!dataStr) return "—";
  return new Date(dataStr).toLocaleDateString("pt-MZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatarTamanho(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
