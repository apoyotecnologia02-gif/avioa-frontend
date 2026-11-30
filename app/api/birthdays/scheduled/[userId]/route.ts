import { parseResponseData } from "@/utils/parse-response-data.util";
import { NextResponse } from "next/server";

async function proxy(
  request: Request,
  method: "PUT" | "DELETE",
  userId: string,
) {
  try {
    const authorization = request.headers.get("authorization");
    const { search } = new URL(request.url);
    const body = method === "PUT" ? await request.text() : undefined;

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/birthdays/scheduled/${userId}${search}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        ...(body ? { body } : {}),
      },
    );

    const data = await parseResponseData(response);
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "No fue posible conectar con el backend" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  return proxy(request, "PUT", userId);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  return proxy(request, "DELETE", userId);
}