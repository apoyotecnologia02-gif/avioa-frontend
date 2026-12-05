import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
const TOKEN_KEY = "portal_access_token";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(TOKEN_KEY)?.value;
    const authorization =
      (token ? `Bearer ${token}` : null) ??
      request.headers.get("authorization");
    const body = await request.formData();
    const response = await fetch(`${API_URL}/password-vault/import`, {
      method: "POST",
      headers: authorization ? { Authorization: authorization } : {},
      body,
      cache: "no-store",
    });

    return new NextResponse(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "No fue posible conectar con el backend" },
      { status: 500 },
    );
  }
}
