import { parseResponseData } from "@/utils/parse-response-data.util";
import { NextResponse } from "next/server";

const BACKEND_URL = `${process.env.NEXT_PUBLIC_API_URL}/leaves`;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const authorization = request.headers.get("AUTHORIZATION");
    const body = await request.json();
    const { id } = await params;

    const response = await fetch(`${BACKEND_URL}/${id}/reject`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        body: JSON.stringify(body),
        ...(authorization ? { Authorization: authorization } : {}),
      },
    });

    const data = await parseResponseData(response);

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { message: "Ocurrio un error al procesar la solicitud." },
      { status: 500 },
    );
  }
}
