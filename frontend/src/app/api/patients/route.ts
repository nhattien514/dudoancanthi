import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.get("search");
  const upstream = await apiClient.getPatients(search);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.createPatient(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
