import { useState } from "react";
import { ROLES } from "../utils/permissions";
import { RoleContext } from "./roleContext";

export function RoleProvider({ children }) {
  const [role, setRole] = useState(ROLES.PROCUREMENT);

  return (
    <RoleContext.Provider value={{ role, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}
