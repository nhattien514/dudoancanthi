import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(request: NextRequest) {
  const phone = request.nextUrl.searchParams.get("phone");
  if (!phone) return Response.json({ error: "phone is required" }, { status: 400 });
  const upstream = await apiClient.checkSpin(phone);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
