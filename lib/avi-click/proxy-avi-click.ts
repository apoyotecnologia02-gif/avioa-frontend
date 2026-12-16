import { parseResponseData } from "@/utils/parse-response-data.util";
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TOKEN_KEY = "portal_access_token";
type Endpoint = "orders" | "clients" | "redactor" | "redactor/options";

export async function proxyAviClick(req: NextRequest, endpoint: Endpoint) {
  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ")
    ? auth.slice(7)
    : req.cookies.get(TOKEN_KEY)?.value;
  if (!token)
    return NextResponse.json(
      { message: "Incia sesión en el portal." },
      { status: 401 },
    );

  const origin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");

  if (
    req.method === "POST" &&
    (fetchSite === "cross-site" ||
      (origin && origin !== req.nextUrl.origin && !auth?.startsWith("Bearer ")))
  ) {
    return NextResponse.json(
      { message: "Solicitud no autorizada." },
      { status: 403 },
    );
  }

  try {
    const body = req.method === "POST" ? await req.text() : undefined;
    if (body && new TextEncoder().encode(body).length > 2_000_000) {
      return NextResponse.json(
        { message: "La solicitud es demasiado extensa. " },
        { status: 413 },
      );
    }

    const response = await fetch(`${API_URL}/avi-click/${endpoint}`, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(55_000),
    });

    const data = await parseResponseData(response);
    return NextResponse.json(data, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { message: "Error de conexión con el servidor. Intenta nuevamente." },
      { status: 502 },
    );
  }
}
