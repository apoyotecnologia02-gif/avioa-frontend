import { NextResponse } from "next/server";

type Context = { params: Promise<{ path?: string[] }> };

async function forward(request: Request, context: Context) {
  const { path = [] } = await context.params;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const valid = path.every((part) => uuid.test(part) || ["templates", "entries", "clone-week", "status", "attendance", "confirm-all", "employees", "owners", "members"].includes(part));
  if (!valid || path.length > 4) return NextResponse.json({ message: "Ruta inválida" }, { status: 400 });
  const authorization = request.headers.get("authorization");
  if (!authorization) return NextResponse.json({ message: "Sesión requerida" }, { status: 401 });
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return NextResponse.json({ message: "API sin configurar" }, { status: 500 });
  try {
    const response = await fetch(`${base}/schedules${path.length ? "/" + path.join("/") : ""}${new URL(request.url).search}`, {
      method: request.method,
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: ["GET", "DELETE"].includes(request.method) ? undefined : await request.text(),
      cache: "no-store",
    });
    return new NextResponse(await response.text(), {
      status: response.status, headers: { "Content-Type": "application/json" },
    });
  } catch {
    return NextResponse.json({ message: "No fue posible conectar con el backend" }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
