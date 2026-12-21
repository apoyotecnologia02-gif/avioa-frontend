import { NextResponse } from "next/server";
import { parseResponseData } from "@/utils/parse-response-data.util";

export async function GET(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/directorio/can-see-credentials`,
      {
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
      },
    );
    return NextResponse.json(await parseResponseData(res), { status: res.status });
  } catch {
    return NextResponse.json({ error: "Error de conexión" }, { status: 500 });
  }
}