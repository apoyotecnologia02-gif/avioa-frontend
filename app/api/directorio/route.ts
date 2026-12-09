import { NextResponse } from "next/server";
import { parseResponseData } from "@/utils/parse-response-data.util";

export async function GET(request: Request) {
  try {
    const auth = request.headers.get("authorization");
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/directorio`, {
      headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
    });
    return NextResponse.json(await parseResponseData(res), { status: res.status });
  } catch { return NextResponse.json({ error: "Error de conexión" }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    const auth = request.headers.get("authorization");
    const body = await request.text();
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/directorio`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
      body,
    });
    return NextResponse.json(await parseResponseData(res), { status: res.status });
  } catch { return NextResponse.json({ error: "Error de conexión" }, { status: 500 }); }
}