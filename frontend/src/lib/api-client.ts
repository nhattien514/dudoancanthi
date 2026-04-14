const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

export const apiClient = {
  predict: (body: unknown) =>
    apiFetch("/predict", { method: "POST", body: JSON.stringify(body) }),

  getPatients: (search?: string | null) =>
    apiFetch(`/api/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  createPatient: (body: unknown) =>
    apiFetch("/api/patients", { method: "POST", body: JSON.stringify(body) }),

  getPatient: (id: string) =>
    apiFetch(`/api/patients/${id}`),

  updatePatient: (id: string, body: unknown) =>
    apiFetch(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(body) }),

  deletePatient: (id: string) =>
    apiFetch(`/api/patients/${id}`, { method: "DELETE" }),

  getPatientPredictions: (id: string) =>
    apiFetch(`/api/patients/${id}/predictions`),

  deletePrediction: (id: string) =>
    apiFetch(`/api/predictions/${id}`, { method: "DELETE" }),
};
