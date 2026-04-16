/**
 * Express web application for PreMO Myopia Prediction.
 *
 * Provides a web interface for clinicians and parents to assess
 * a child's risk of developing myopia using the PreMO risk indicator.
 */

import "dotenv/config";
import express, { Request, Response } from "express";
import path from "path";
import { calculatePremo, RiskLevel, Lang } from "./premo-engine";
import { calculateClinical, type Sex } from "./clinical-engine";
import pool from "./db";
import { runMigrations } from "./migrate";
import spinRouter from "./routes/spin";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(express.json());

// CORS - allow frontend origin
app.use((_req, res, next) => {
  const origin = _req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (_req.method === "OPTIONS") { res.sendStatus(204); return; }
  next();
});

// Serve static files
app.use("/static", express.static(path.join(__dirname, "..", "static")));

// Serve index.html
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, "..", "templates", "index.html"));
});

// ==================== Prediction Endpoint ====================

interface PredictBody {
  age: number;
  ser: number;
  axial_length: number;
  num_myopic_parents: number;
  lang?: string;
  patient_id?: number;
}

const RISK_COLORS: Record<RiskLevel, string> = {
  [RiskLevel.NO_RISK]: "#22c55e",
  [RiskLevel.LOW]: "#eab308",
  [RiskLevel.MODERATE]: "#f97316",
  [RiskLevel.HIGH]: "#ef4444",
};

app.post("/predict", async (req: Request<{}, {}, PredictBody>, res: Response) => {
  try {
    const { age, ser, axial_length, num_myopic_parents, lang = "vi", patient_id } = req.body;

    const validLang: Lang = lang === "en" ? "en" : "vi";

    const result = calculatePremo({
      age: Number(age),
      ser: Number(ser),
      axialLength: Number(axial_length),
      numMyopicParents: Number(num_myopic_parents),
      lang: validLang,
    });

    // Save prediction to database if patient_id is provided
    let savedPredictionId: number | null = null;
    if (patient_id) {
      try {
        const insertResult = await pool.query(
          `INSERT INTO predictions
           (patient_id, age, ser, axial_length, num_myopic_parents,
            age_group, total_score, max_score, parental_score, ser_score, al_score,
            risk_level, risk_label, risk_description, predicted_onset,
            sensitivity, specificity, auc)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
           RETURNING prediction_id`,
          [
            patient_id, Number(age), Number(ser), Number(axial_length), Number(num_myopic_parents),
            result.ageGroup, result.totalScore, result.maxScore,
            result.parentalScore, result.serScore, result.alScore,
            result.riskLevel, result.riskLabel, result.riskDescription, result.predictedOnset,
            result.sensitivity, result.specificity, result.auc,
          ]
        );
        savedPredictionId = insertResult.rows[0].prediction_id;
      } catch (dbErr) {
        console.error("Failed to save prediction:", dbErr);
      }
    }

    res.json({
      success: true,
      prediction_id: savedPredictionId,
      total_score: result.totalScore,
      max_score: result.maxScore,
      risk_level: result.riskLevel,
      risk_label: result.riskLabel,
      risk_description: result.riskDescription,
      risk_color: RISK_COLORS[result.riskLevel],
      parental_score: result.parentalScore,
      ser_score: result.serScore,
      al_score: result.alScore,
      age_group: result.ageGroup,
      predicted_onset: result.predictedOnset,
      sensitivity: result.sensitivity,
      specificity: result.specificity,
      auc: result.auc,
      score_breakdown: {
        parental: {
          score: result.parentalScore,
          max: result.ageGroup === "6-8" ? 3 : 2,
        },
        ser: {
          score: result.serScore,
          max: result.ageGroup === "6-8" ? 3 : 2,
        },
        axial_length: {
          score: result.alScore,
          max: result.ageGroup === "6-8" ? 3 : 2,
        },
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Dữ liệu không hợp lệ";
    res.status(400).json({ success: false, error: message });
  }
});

// ==================== Patient CRUD ====================

// Create patient
app.post("/api/patients", async (req: Request, res: Response) => {
  try {
    const { full_name, date_of_birth, gender, phone, email, parent_name, notes } = req.body;
    if (!full_name || !date_of_birth || !gender) {
      res.status(400).json({ success: false, error: "Thiếu thông tin bắt buộc (họ tên, ngày sinh, giới tính)" });
      return;
    }
    const result = await pool.query(
      `INSERT INTO patients (full_name, date_of_birth, gender, phone, email, parent_name, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [full_name, date_of_birth, gender, phone || null, email || null, parent_name || null, notes || null]
    );
    res.status(201).json({ success: true, patient: result.rows[0] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi tạo bệnh nhân";
    res.status(500).json({ success: false, error: message });
  }
});

// List patients (with search)
app.get("/api/patients", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    let query = "SELECT * FROM patients";
    const params: string[] = [];
    if (search) {
      query += " WHERE full_name ILIKE $1 OR phone ILIKE $1 OR email ILIKE $1";
      params.push(`%${search}%`);
    }
    query += " ORDER BY created_at DESC LIMIT 100";
    const result = await pool.query(query, params);
    res.json({ success: true, patients: result.rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi truy vấn";
    res.status(500).json({ success: false, error: message });
  }
});

// Get single patient
app.get("/api/patients/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM patients WHERE patient_id = $1", [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy bệnh nhân" });
      return;
    }
    res.json({ success: true, patient: result.rows[0] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi truy vấn";
    res.status(500).json({ success: false, error: message });
  }
});

// Update patient
app.put("/api/patients/:id", async (req: Request, res: Response) => {
  try {
    const { full_name, date_of_birth, gender, phone, email, parent_name, notes } = req.body;
    const result = await pool.query(
      `UPDATE patients SET full_name=$1, date_of_birth=$2, gender=$3, phone=$4, email=$5,
       parent_name=$6, notes=$7, updated_at=now()
       WHERE patient_id=$8 RETURNING *`,
      [full_name, date_of_birth, gender, phone || null, email || null, parent_name || null, notes || null, req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy bệnh nhân" });
      return;
    }
    res.json({ success: true, patient: result.rows[0] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi cập nhật";
    res.status(500).json({ success: false, error: message });
  }
});

// Delete patient
app.delete("/api/patients/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query("DELETE FROM patients WHERE patient_id=$1 RETURNING patient_id", [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy bệnh nhân" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi xóa";
    res.status(500).json({ success: false, error: message });
  }
});

// ==================== Prediction History ====================

// Get predictions for a patient
app.get("/api/patients/:id/predictions", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      "SELECT * FROM predictions WHERE patient_id = $1 ORDER BY created_at DESC",
      [req.params.id]
    );
    res.json({ success: true, predictions: result.rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi truy vấn";
    res.status(500).json({ success: false, error: message });
  }
});

// Delete a prediction
app.delete("/api/predictions/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      "DELETE FROM predictions WHERE prediction_id=$1 RETURNING prediction_id",
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy dữ liệu" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi xóa";
    res.status(500).json({ success: false, error: message });
  }
});

// ==================== Scoring Table API ====================

app.get("/api/scoring-table", (_req: Request, res: Response) => {
  res.json({
    age_6_8: {
      max_score: 9,
      parental_myopia: [
        { category: "Không có bố mẹ cận thị", score: 0 },
        { category: "1 bố/mẹ cận thị", score: 2 },
        { category: "2 bố mẹ cận thị", score: 3 },
      ],
      ser: [
        { category: "> +1.00 D", score: 0 },
        { category: "+0.75 đến +1.00 D", score: 2 },
        { category: "< +0.75 D", score: 3 },
      ],
      axial_length: [
        { category: "< 22.94 mm", score: 0 },
        { category: "22.94 – 23.11 mm", score: 1 },
        { category: "23.12 – 23.18 mm", score: 2 },
        { category: "≥ 23.19 mm", score: 3 },
      ],
    },
    age_9_10: {
      max_score: 6,
      parental_myopia: [
        { category: "Không có bố mẹ cận thị", score: 0 },
        { category: "1 bố/mẹ cận thị", score: 1 },
        { category: "2 bố mẹ cận thị", score: 2 },
      ],
      ser: [
        { category: "> +0.875 D", score: 0 },
        { category: "+0.375 đến +0.875 D", score: 1 },
        { category: "< +0.375 D", score: 2 },
      ],
      axial_length: [
        { category: "< 23.33 mm", score: 0 },
        { category: "23.33 – 23.61 mm", score: 1 },
        { category: "≥ 23.62 mm", score: 2 },
      ],
    },
    risk_categories: [
      { score: "0", level: "Không có nguy cơ", prediction: "Duy trì chính thị" },
      { score: "1-3", level: "Nguy cơ thấp", prediction: "Cận thị trước 16 tuổi" },
      { score: "4-6", level: "Nguy cơ trung bình", prediction: "Cận thị trước 13 tuổi" },
      { score: "7-9", level: "Nguy cơ cao", prediction: "Cận thị trước 10 tuổi" },
    ],
  });
});

// ==================== Clinical Assessment Endpoint ====================

interface ClinicalBody {
  age: number;
  sex: Sex;
  ser: number;
  axial_length: number;
  num_myopic_parents: number;
  corneal_radius?: number;
  prev_axial_length?: number;
  months_since_prev?: number;
  computer_hours_per_day?: number;
  outdoor_hours_per_day?: number;
  lang?: string;
  patient_id?: number;
}

const TIER_COLORS: Record<string, string> = {
  safe: "#22c55e",
  warning: "#f97316",
  intervention: "#ef4444",
};

app.post("/clinical-assessment", async (req: Request<{}, {}, ClinicalBody>, res: Response) => {
  try {
    const b = req.body;
    const validLang: Lang = b.lang === "en" ? "en" : "vi";

    const result = calculateClinical({
      age: Number(b.age),
      sex: b.sex,
      ser: Number(b.ser),
      axialLength: Number(b.axial_length),
      numMyopicParents: Number(b.num_myopic_parents),
      cornealRadius: b.corneal_radius != null ? Number(b.corneal_radius) : undefined,
      prevAxialLength: b.prev_axial_length != null ? Number(b.prev_axial_length) : undefined,
      monthsSincePrev: b.months_since_prev != null ? Number(b.months_since_prev) : undefined,
      computerHoursPerDay: b.computer_hours_per_day != null ? Number(b.computer_hours_per_day) : undefined,
      outdoorHoursPerDay: b.outdoor_hours_per_day != null ? Number(b.outdoor_hours_per_day) : undefined,
      lang: validLang,
    });

    let savedId: number | null = null;
    if (b.patient_id) {
      try {
        const insert = await pool.query(
          `INSERT INTO clinical_assessments
           (patient_id, age, sex, ser, axial_length, corneal_radius, al_cr_ratio,
            prev_axial_length, months_since_prev, al_growth_per_year,
            num_myopic_parents, computer_hours_per_day, outdoor_hours_per_day, env_risk_score,
            al_tier, alcr_tier, growth_tier, ser_tier, overall_tier, overall_label, recommendations)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
           RETURNING assessment_id`,
          [
            b.patient_id, Number(b.age), b.sex, Number(b.ser), Number(b.axial_length),
            b.corneal_radius ?? null, result.alCrRatio,
            b.prev_axial_length ?? null, b.months_since_prev ?? null, result.alGrowthPerYear,
            Number(b.num_myopic_parents),
            b.computer_hours_per_day ?? null, b.outdoor_hours_per_day ?? null, result.envRiskScore,
            result.alTier, result.alcrTier, result.growthTier, result.serTier,
            result.overallTier, result.overallLabel, JSON.stringify(result.recommendations),
          ]
        );
        savedId = insert.rows[0].assessment_id;
      } catch (dbErr) {
        console.error("Failed to save clinical assessment:", dbErr);
      }
    }

    res.json({
      success: true,
      assessment_id: savedId,
      tier_color: TIER_COLORS[result.overallTier],
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Dữ liệu không hợp lệ";
    res.status(400).json({ success: false, error: message });
  }
});

app.delete("/api/clinical-assessments/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      "DELETE FROM clinical_assessments WHERE assessment_id=$1 RETURNING assessment_id",
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy dữ liệu" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi xóa";
    res.status(500).json({ success: false, error: message });
  }
});

app.get("/api/patients/:id/clinical-assessments", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      "SELECT * FROM clinical_assessments WHERE patient_id = $1 ORDER BY created_at DESC",
      [req.params.id]
    );
    res.json({ success: true, assessments: result.rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi truy vấn";
    res.status(500).json({ success: false, error: message });
  }
});

app.use("/api/spin", spinRouter);

// ==================== Start Server ====================

async function startServer() {
  try {
    await runMigrations();
    console.log("Database connected and migrations applied.");
  } catch (err) {
    console.warn("Database not available, running without persistence:", (err as Error).message);
  }

  app.listen(PORT, () => {
    console.log(`PreMO server running at http://localhost:${PORT}`);
  });
}

startServer();

export default app;
