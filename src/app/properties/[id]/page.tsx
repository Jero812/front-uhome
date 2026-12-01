import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PropertyDetailView } from "@/components/properties/PropertyDetailView";

export const metadata: Metadata = {
  title: "Detalle de propiedad | UHome",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    notFound();
  }

  return <PropertyDetailView propertyId={Number(id)} />;
}
