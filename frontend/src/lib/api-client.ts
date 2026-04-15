const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Thin HTTP wrapper around the Express backend.
 * Returns the raw Response — callers are responsible for checking response.ok / status.
 * All proxy route handlers in /app/api/ use this and forward status codes to the browser.
 */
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
  predict: (body: Record<string, unknown>) =>
    apiFetch("/predict", { method: "POST", body: JSON.stringify(body) }),

  clinicalAssessment: (body: Record<string, unknown>) =>
    apiFetch("/clinical-assessment", { method: "POST", body: JSON.stringify(body) }),

  getPatientAssessments: (id: string) =>
    apiFetch(`/api/patients/${id}/clinical-assessments`),

  deleteAssessment: (id: string) =>
    apiFetch(`/api/clinical-assessments/${id}`, { method: "DELETE" }),

  getPatients: (search?: string | null) =>
    apiFetch(`/api/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  createPatient: (body: Record<string, unknown>) =>
    apiFetch("/api/patients", { method: "POST", body: JSON.stringify(body) }),

  getPatient: (id: string) =>
    apiFetch(`/api/patients/${id}`),

  updatePatient: (id: string, body: Record<string, unknown>) =>
    apiFetch(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(body) }),

  deletePatient: (id: string) =>
    apiFetch(`/api/patients/${id}`, { method: "DELETE" }),

  getPatientPredictions: (id: string) =>
    apiFetch(`/api/patients/${id}/predictions`),

  deletePrediction: (id: string) =>
    apiFetch(`/api/predictions/${id}`, { method: "DELETE" }),

  checkSpin: (phone: string) =>
    apiFetch(`/api/spin/check?phone=${encodeURIComponent(phone)}`),

  saveSpin: (body: { phone: string; prizeIndex: number; prizeName: string }) =>
    apiFetch("/api/spin", { method: "POST", body: JSON.stringify(body) }),

  registerSpin: (body: { phone: string; fullName: string }) =>
    apiFetch("/api/spin/register", { method: "POST", body: JSON.stringify(body) }),

  getWinners: () =>
    apiFetch("/api/spin/winners"),
};
