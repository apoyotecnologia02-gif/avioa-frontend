import { NextResponse } from "next/server";
import { parseResponseData } from "@/utils/parse-response-data.util";

export async function DELETE(request: Request, { params }: { params: Promise<{ attachmentId: string }> }) {
  const { attachmentId } = await params;
  const auth = request.headers.get("authorization");
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/directorio/attachments/${attachmentId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
  });
  return NextResponse.json(await parseResponseData(res), { status: res.status });
}