import { NextRequest, NextResponse } from "next/server";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
const TOKEN_KEY = "portal_access_token";

async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
    .replace(/^\/api\/external-access\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");

  const target =
    `${API_URL}/external-access` +
    (path ? `/${path}` : "") +
    req.nextUrl.search;

  const token =
    req.cookies.get(TOKEN_KEY)?.value ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    req.headers.get("x-access-token");

  try {
    const response = await fetch(target, {
      method: req.method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "Content-Type": "application/json",
      },
      ...(req.method === "GET" || req.method === "HEAD"
        ? {}
        : { body: await req.text() }),
      cache: "no-store",
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const type = response.headers.get("content-type") ?? "";

    if (type.includes("application/json")) {
      const text = await response.text();
      if (!text) {
        return NextResponse.json(null, { status: response.status });
      }
      return NextResponse.json(JSON.parse(text), { status: response.status });
    }

    const body = await response.text();
    return new NextResponse(body, {
      status: response.status,
      headers: { "Content-Type": type || "text/plain" },
    });
  } catch {
    return NextResponse.json(
      { message: "Error de conexión con el servidor" },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
