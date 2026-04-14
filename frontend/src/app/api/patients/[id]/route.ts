import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.getPatient(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const upstream = await apiClient.updatePatient(id, body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.deletePatient(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
