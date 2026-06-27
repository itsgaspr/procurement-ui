export const ROLES = {
  SOLICITANTE: "solicitante",
  PROCUREMENT: "procurement",
  ADMIN: "admin",
  CONTABILIDADE: "contabilidade",
  WAREHOUSE: "warehouse",
};

export const ROLE_LABELS = {
  solicitante: "Solicitante",
  procurement: "Procurement Manager",
  admin: "Administrador",
  contabilidade: "Contabilidade",
  warehouse: "Armazém",
};

const PERMISSIONS = {
  createOrder: ["solicitante", "procurement"],
  editOrder: ["solicitante", "procurement"],
  submitOrder: ["solicitante", "procurement"],
  cancelOrder: ["solicitante", "procurement"],
  addQuotation: ["procurement"],
  compareQuotations: ["procurement", "admin", "contabilidade"],
  selectQuotations: ["procurement"],
  approveProcurement: ["procurement"],
  approveAdmin: ["admin"],
  approveAccounting: ["contabilidade"],
  rejectOrder: ["procurement", "admin", "contabilidade"],
  warehouseView: ["warehouse", "procurement", "admin", "solicitante", "contabilidade"],
  warehouseReceive: ["warehouse"],
};

export function can(role, action) {
  return PERMISSIONS[action]?.includes(role) ?? false;
}
