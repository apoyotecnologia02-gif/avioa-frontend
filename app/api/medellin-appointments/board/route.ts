import { NextResponse } from "next/server";
import { parseResponseData } from "@/utils/parse-response-data.util";

export async function GET(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const { search } = new URL(request.url);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/medellin-appointments/board${search}`,
      {
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
      },
    );

    const data = await parseResponseData(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: "Error de conexión" }, { status: 500 });
  }
}