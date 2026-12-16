import { proxyAviClick } from "@/lib/avi-click/proxy-avi-click";
import { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return proxyAviClick(req, "redactor/options");
}
