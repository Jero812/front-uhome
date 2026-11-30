"use client";

import { Navbar } from "@/components/ui/Navbar";
import { UserMenu } from "@/components/ui/UserMenu";
import { appNavLinks } from "@/content/navigation";
import { useSessionStore } from "@/stores/useSessionStore";

/** Navbar de las pantallas privadas: solo muestra los enlaces del rol actual. */
export function AppNavbar({ activeHref }: { activeHref?: string }) {
  const role = useSessionStore((state) => state.role);

  const links = appNavLinks.filter(
    (link) => !link.roles || (role !== null && link.roles.includes(role)),
  );

  return (
    <Navbar links={links} account={<UserMenu />} activeHref={activeHref} />
  );
}
