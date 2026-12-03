import { OffersNativeReadOnly } from "@/components/offers-manager/OffersNativeReadOnly";
import { OffersWorkspaceProvider } from "@/components/offers-manager/OffersWorkspaceProvider";
export default function Page() {
  return (
    <OffersWorkspaceProvider>
      <OffersNativeReadOnly />
    </OffersWorkspaceProvider>
  );
}
