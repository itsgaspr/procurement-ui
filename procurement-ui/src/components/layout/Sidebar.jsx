import { NavLink } from "react-router-dom";
import {
  BuildingStorefrontIcon,
  ClipboardDocumentListIcon,
  DocumentPlusIcon,
  QueueListIcon,
  ScaleIcon,
  TruckIcon,
} from "@heroicons/react/24/outline";
import { useRole } from "../../hooks/useRole";
import { ROLE_LABELS, ROLES, can } from "../../utils/permissions";

const MENU = [
  { to: "/procurement/orders/new", label: "Nova Compra", icon: DocumentPlusIcon, action: "createOrder" },
  { to: "/procurement/orders", label: "Ordens de Compra", icon: QueueListIcon },
  { to: "/warehouse", label: "Armazém", icon: BuildingStorefrontIcon, action: "warehouseView" },
  { to: "/warehouse/receive", label: "Receber Mercadoria", icon: TruckIcon, action: "warehouseReceive" },
];

export default function Sidebar() {
  const { role, setRole } = useRole();

  const navClass = ({ isActive }) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
      isActive ? "bg-brand-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-slate-900 text-white">
      <div className="border-b border-slate-700 px-5 py-6">
        <p className="text-3xl font-semibold uppercase tracking-widest text-brand-100">SmartBP</p>
        <h1 className="mt-1 text-lg font-semibold">Procurement</h1>
        <p className="mt-0.5 text-sm text-slate-400">Gestão de compras</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {MENU.filter((item) => !item.action || can(role, item.action)).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={navClass} end={to === "/procurement/orders"}>
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}

        {can(role, "addQuotation") && (
          <p className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Cotações
          </p>
        )}
        {can(role, "addQuotation") && (
          <NavLink to="/procurement/orders" className={navClass}>
            <ClipboardDocumentListIcon className="h-5 w-5 shrink-0" />
            Adicionar / Comparar
          </NavLink>
        )}
        {can(role, "compareQuotations") && (
          <NavLink to="/procurement/orders" className={navClass}>
            <ScaleIcon className="h-5 w-5 shrink-0" />
            Comparar Cotações
          </NavLink>
        )}
      </nav>

      <div className="border-t border-slate-700 p-4">
        <label className="mb-1 block text-xs text-slate-400">Perfil (demo)</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-sm text-white"
        >
          {Object.values(ROLES).map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
      </div>

      <footer className="border-t border-slate-700 px-5 py-4 text-xs text-slate-400">
        <p>© 2026 SmartBP</p>
      </footer>
    </aside>
  );
}
