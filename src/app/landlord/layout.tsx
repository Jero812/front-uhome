import type { ReactNode } from "react";

import { ProtectedRoute } from "../../components/auth/ProtectedRoute";

export default function LandlordLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["landlord"]}>
      {children}
    </ProtectedRoute>
  );
}
