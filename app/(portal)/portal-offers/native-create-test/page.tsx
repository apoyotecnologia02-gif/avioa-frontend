import { redirect } from "next/navigation";
// The old create test omitted its required save handler. Use the real native workspace.
export default function NativeCreateTestPage() { redirect("/portal-offers?tab=ofertas"); }
