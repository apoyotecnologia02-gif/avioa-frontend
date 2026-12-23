import { NextRequest } from "next/server";
async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname.split("/api/areas")[1] ?? "";
  const allowed =
    req.method === "GET"
      ? /^(?:|\/[a-f0-9-]{36}\/impact)$/
      : req.method === "PATCH"
        ? /^\/(?:[a-f0-9-]{36}|exceptions\/[a-f0-9-]{36}\/revoke)$/
        : /^$/;
  if (!allowed.test(path)) return new Response(null, { status: 404 });
  const res = await fetch(process.env.NEXT_PUBLIC_API_URL + "/areas" + path, {
    method: req.method,
    headers: {
      Authorization: req.headers.get("authorization") ?? "",
      "Content-Type": "application/json",
    },
    body: req.method === "GET" ? undefined : await req.text(),
    cache: "no-store",
    redirect: "error",
  });
  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
    },
  });
}
export { proxy as GET, proxy as POST, proxy as PATCH };
