import type { Metadata } from "next";

import { AdminDashboardView } from "@/components/admin/AdminDashboardView";

export const metadata: Metadata = {
  title: "Administración | UHome",
};

export default function AdminPage() {
  return <AdminDashboardView />;
}
