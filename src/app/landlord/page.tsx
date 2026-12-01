import type { Metadata } from "next";

import { LandlordDashboardView } from "@/components/landlord/LandlordDashboardView";

export const metadata: Metadata = {
  title: "Mis propiedades | UHome",
};

export default function LandlordPage() {
  return <LandlordDashboardView />;
}
