import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PropertyForm } from "@/components/landlord/PropertyForm";

export const metadata: Metadata = {
  title: "Editar propiedad | UHome",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditLandlordPropertyPage({ params }: PageProps) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    notFound();
  }

  return <PropertyForm mode="edit" propertyId={Number(id)} />;
}
