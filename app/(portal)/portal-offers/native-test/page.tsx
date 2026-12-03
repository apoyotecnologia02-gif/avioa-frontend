import { OffersWorkspaceProvider } from "@/components/offers-manager/OffersWorkspaceProvider";
import { OffersNativeReadOnly } from "@/components/offers-manager/OffersNativeReadOnly";

export default function NativeTestPage() {
  return <OffersWorkspaceProvider><OffersNativeReadOnly /></OffersWorkspaceProvider>;
}
