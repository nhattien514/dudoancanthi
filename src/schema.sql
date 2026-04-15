-- PreMO Myopia Prediction Database Schema

CREATE TABLE IF NOT EXISTS patients (
  patient_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  phone TEXT,
  email TEXT,
  parent_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patients_full_name ON patients (full_name);
CREATE INDEX IF NOT EXISTS idx_patients_created_at ON patients (created_at);

CREATE TABLE IF NOT EXISTS predictions (
  prediction_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id BIGINT NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  age DOUBLE PRECISION NOT NULL,
  ser DOUBLE PRECISION NOT NULL,
  axial_length DOUBLE PRECISION NOT NULL,
  num_myopic_parents INTEGER NOT NULL CHECK (num_myopic_parents IN (0, 1, 2)),
  age_group TEXT NOT NULL,
  total_score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  parental_score INTEGER NOT NULL,
  ser_score INTEGER NOT NULL,
  al_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  risk_label TEXT NOT NULL,
  risk_description TEXT NOT NULL,
  predicted_onset TEXT NOT NULL,
  sensitivity DOUBLE PRECISION NOT NULL,
  specificity DOUBLE PRECISION NOT NULL,
  auc DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_predictions_patient_id ON predictions (patient_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON predictions (created_at);

-- Advanced clinical assessment (AL/CR ratio, growth rate, environmental factors)
CREATE TABLE IF NOT EXISTS clinical_assessments (
  assessment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id BIGINT NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  age DOUBLE PRECISION NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
  ser DOUBLE PRECISION NOT NULL,
  axial_length DOUBLE PRECISION NOT NULL,
  corneal_radius DOUBLE PRECISION,
  al_cr_ratio DOUBLE PRECISION,
  prev_axial_length DOUBLE PRECISION,
  months_since_prev DOUBLE PRECISION,
  al_growth_per_year DOUBLE PRECISION,
  num_myopic_parents INTEGER NOT NULL CHECK (num_myopic_parents IN (0, 1, 2)),
  computer_hours_per_day DOUBLE PRECISION,
  outdoor_hours_per_day DOUBLE PRECISION,
  env_risk_score DOUBLE PRECISION,
  al_tier TEXT,
  alcr_tier TEXT,
  growth_tier TEXT,
  ser_tier TEXT,
  overall_tier TEXT NOT NULL,
  overall_label TEXT NOT NULL,
  recommendations JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clinical_patient_id ON clinical_assessments (patient_id);
CREATE INDEX IF NOT EXISTS idx_clinical_created_at ON clinical_assessments (created_at);

CREATE TABLE IF NOT EXISTS spin_results (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  prize_index INTEGER NOT NULL,
  prize_name TEXT NOT NULL,
  full_name TEXT,
  spun_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  registered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_spin_results_phone ON spin_results (phone);
