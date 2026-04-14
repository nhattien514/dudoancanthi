export type Lang = "vi" | "en";

export const RISK_LEVEL_MAP = {
  no_risk: "no_risk",
  low: "low",
  moderate: "moderate",
  high: "high",
} as const;

export type RiskLevelKey = keyof typeof RISK_LEVEL_MAP;

export interface Patient {
  patient_id: number;
  full_name: string;
  date_of_birth: string;
  gender: "male" | "female";
  phone?: string;
  email?: string;
  parent_name?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PredictionRecord {
  prediction_id: number;
  patient_id: number;
  age: number;
  ser: number;
  axial_length: number;
  num_myopic_parents: number;
  age_group: string;
  total_score: number;
  max_score: number;
  parental_score: number;
  ser_score: number;
  al_score: number;
  risk_level: string;
  risk_label: string;
  risk_description: string;
  predicted_onset: string;
  sensitivity: number;
  specificity: number;
  auc: number;
  created_at: string;
}

export interface PredictResponse {
  success: boolean;
  prediction_id?: number | null;
  total_score: number;
  max_score: number;
  risk_level: string;
  risk_label: string;
  risk_description: string;
  risk_color: string;
  parental_score: number;
  ser_score: number;
  al_score: number;
  age_group: string;
  predicted_onset: string;
  sensitivity: number;
  specificity: number;
  auc: number;
  score_breakdown: {
    parental: { score: number; max: number };
    ser: { score: number; max: number };
    axial_length: { score: number; max: number };
  };
  error?: string;
}
