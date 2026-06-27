import { can } from "../utils/permissions";
import { useRole } from "../hooks/useRole";
import PageShell from "./ui/PageShell";

export default function ProtectedRoute({ action, children }) {
  const { role } = useRole();

  if (!can(role, action)) {
    return (
      <PageShell
        title="Sem permissão"
        alert="O teu perfil actual não tem acesso a esta funcionalidade. Muda o perfil no menu lateral para testar."
        alertType="erro"
      />
    );
  }

  return children;
}
