import { NextResponse } from "next/server";
import { parseResponseData } from "@/utils/parse-response-data.util";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = request.headers.get("authorization");
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/directorio/${id}/attachments`, {
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
  });
  return NextResponse.json(await parseResponseData(res), { status: res.status });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = request.headers.get("authorization");
  const formData = await request.formData();
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/directorio/${id}/attachments`, {
    method: "POST",
    headers: { ...(auth ? { Authorization: auth } : {}) },
    body: formData,
  });
  return NextResponse.json(await parseResponseData(res), { status: res.status });
}