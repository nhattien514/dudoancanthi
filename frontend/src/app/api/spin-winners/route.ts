import { apiClient } from "@/lib/api-client";

export async function GET() {
  const upstream = await apiClient.getWinners();
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
