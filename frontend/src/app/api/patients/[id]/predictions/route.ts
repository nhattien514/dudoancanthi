import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.getPatientPredictions(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
