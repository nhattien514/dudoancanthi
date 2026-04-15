import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.clinicalAssessment(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
