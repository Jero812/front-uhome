import type { Metadata } from "next";

import { PropertyForm } from "@/components/landlord/PropertyForm";

export const metadata: Metadata = {
  title: "Publicar propiedad | UHome",
};

export default function NewLandlordPropertyPage() {
  return <PropertyForm mode="create" />;
}
