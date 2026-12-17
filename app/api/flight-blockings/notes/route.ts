import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
const TOKEN_KEY = "portal_access_token";

function getToken(req: NextRequest): string | null {
  let token = req.cookies.get(TOKEN_KEY)?.value;
  if (!token) {
    const authorization = req.headers.get("authorization");
    if (authorization?.startsWith("Bearer ")) token = authorization.slice(7);
  }
  if (!token) token = req.headers.get("x-access-token") || undefined;
  return token || null;
}

export async function POST(req: NextRequest) {
  const token = getToken(req);
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const payload = await req.json();
    const blockId = typeof payload?.blockId === "string" ? payload.blockId : "";
    const notes = typeof payload?.notes === "string" ? payload.notes : null;
    if (!blockId || notes === null || notes.length > 2000) {
      return NextResponse.json(
        { error: "Se requiere blockId y una observación de hasta 2000 caracteres." },
        { status: 400 },
      );
    }

    const response = await fetch(`${API_URL}/flight-blockings/notes`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ blockId, notes }),
      cache: "no-store",
    });
    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error proxy POST flight-blockings notes:", error);
    return NextResponse.json(
      { error: "Error de conexión con el servidor" },
      { status: 500 },
    );
  }
}
