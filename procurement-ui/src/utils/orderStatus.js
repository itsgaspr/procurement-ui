const STATUS_LABELS = {
  RASCUNHO: "Rascunho",
  SUBMETIDA: "Submetida",
  AGUARDANDO_COTACOES: "Aguardando Cotações",
  APROVADA_PROCUREMENT: "Aprovada Procurement",
  APROVADA_ADMIN: "Aprovada Admin",
  APROVADA_CONTABILIDADE: "Aprovada Contabilidade",
  ENVIADA: "Enviada",
  PARCIALMENTE_RECEBIDA: "Parcialmente Recebida",
  RECEBIDA: "Recebida",
  PAGO: "Pago",
  FECHADA: "Fechada",
  CANCELADA: "Cancelada",
  REJEITADA: "Rejeitada",
};

export function getStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

export const APPROVAL_FLOW = [
  "RASCUNHO",
  "AGUARDANDO_COTACOES",
  "APROVADA_PROCUREMENT",
  "APROVADA_ADMIN",
  "APROVADA_CONTABILIDADE",
  "ENVIADA",
  "RECEBIDA",
  "PAGO",
  "FECHADA",
];
