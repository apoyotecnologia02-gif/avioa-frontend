import { proxyAviClick } from "@/lib/avi-click/proxy-avi-click";
import { NextRequest } from "next/server";

export const maxDuration = 60;

export function GET(req: NextRequest) {
  return proxyAviClick(req, "redactor");
}

export function POST(req: NextRequest) {
  return proxyAviClick(req, "redactor");
}
