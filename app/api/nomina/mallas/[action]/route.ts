import { NextResponse } from "next/server";

type Context = { params: Promise<{ action: string }> };

async function forward(request: Request, context: Context) {
  const { action } = await context.params;
  if (!((request.method === "GET" && action === "liquidacion") ||
    (request.method === "PATCH" && action === "liquidar"))) {
    return NextResponse.json({ message: "Ruta inválida" }, { status: 400 });
  }
  const authorization = request.headers.get("authorization");
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!authorization) return NextResponse.json({ message: "Sesión requerida" }, { status: 401 });
  if (!base) return NextResponse.json({ message: "API sin configurar" }, { status: 500 });
  try {
    const response = await fetch(`${base}/nomina/mallas/${action}${new URL(request.url).search}`, {
      method: request.method,
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: request.method === "PATCH" ? await request.text() : undefined,
      cache: "no-store",
    });
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return NextResponse.json({ message: "No fue posible conectar con el backend" }, { status: 502 });
  }
}
export const GET = forward;
export const PATCH = forward;
