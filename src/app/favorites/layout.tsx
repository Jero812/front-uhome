import type { ReactNode } from "react";

import { ProtectedRoute } from "../../components/auth/ProtectedRoute";
import { FAVORITES_ROLES } from "../../content/navigation";

export default function FavoritesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={FAVORITES_ROLES}>
      {children}
    </ProtectedRoute>
  );
}
