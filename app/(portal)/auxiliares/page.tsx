"use client";
import { useModulePermission } from "@/hooks/useModulePermission";
import AuxiliaryDashboard from "@/components/auxiliary-operational/auxiliary-dashboard";
import AuxiliaryAccessNotice from "@/components/auxiliary-operational/access-notice";
export default function Page() {
  const permission = useModulePermission("AUXILIARY");
  if (!permission.canAccess) return <AuxiliaryAccessNotice />;
  return <AuxiliaryDashboard />;
}
