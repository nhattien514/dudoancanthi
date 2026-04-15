/**
 * Advanced Clinical Myopia Assessment Engine.
 *
 * Multi-factor risk stratification based on:
 *  - AL/CR ratio (sensitive diagnostic, threshold 3.035 for myopia)
 *  - Sex-specific axial length norms (Bảng 3)
 *  - Annual AL growth rate (≥0.33 mm/yr = high risk per onset threshold)
 *  - Hyperopic reserve (SER) by age
 *  - Vietnam environmental betas: computer +0.208, outdoor -0.289
 *
 * Tier system: safe / warning (pre-myopia) / intervention (myopia).
 */

export type Lang = "vi" | "en";
export type Sex = "male" | "female";
export type Tier = "safe" | "warning" | "intervention";

export interface ClinicalInput {
  age: number;
  sex: Sex;
  ser: number;
  axialLength: number;
  numMyopicParents: number;
  cornealRadius?: number;
  prevAxialLength?: number;
  monthsSincePrev?: number;
  computerHoursPerDay?: number;
  outdoorHoursPerDay?: number;
  lang?: Lang;
}

export interface ClinicalRecommendation {
  key: string;
  title: string;
  desc: string;
  severity: Tier;
}

export interface ClinicalResult {
  age: number;
  sex: Sex;
  alCrRatio: number | null;
  alGrowthPerYear: number | null;
  envRiskScore: number | null;
  alTier: Tier;
  alcrTier: Tier | null;
  growthTier: Tier | null;
  serTier: Tier;
  overallTier: Tier;
  overallLabel: string;
  overallDescription: string;
  recommendations: ClinicalRecommendation[];
  thresholds: {
    al: { safe: number; warning: number };
    alcr: { safe: number; intervention: number };
    growth: { safe: number; intervention: number };
  };
}

const LABELS: Record<Lang, Record<Tier, [string, string]>> = {
  vi: {
    safe: ["An toàn", "Trục nhãn cầu và các chỉ số sinh trắc trong giới hạn bình thường."],
    warning: ["Cảnh báo (Tiền cận thị)", "Có dấu hiệu nguy cơ – cần theo dõi sát và can thiệp dự phòng."],
    intervention: ["Can thiệp (Cận thị)", "Đã đạt ngưỡng cận thị – cần phối hợp điều trị kiểm soát tiến triển."],
  },
  en: {
    safe: ["Safe", "Axial length and biometric indicators are within normal range."],
    warning: ["Warning (Pre-myopia)", "Risk markers detected – close monitoring and prevention recommended."],
    intervention: ["Intervention (Myopia)", "Myopia threshold reached – combined progression control therapy advised."],
  },
};

function tierMax(...tiers: (Tier | null)[]): Tier {
  if (tiers.includes("intervention")) return "intervention";
  if (tiers.includes("warning")) return "warning";
  return "safe";
}

function classifyAl(al: number, sex: Sex): { tier: Tier; safe: number; warning: number } {
  // Bảng 3: nam <23.20 / 23.20-24.08 / >24.08; nữ <22.70 / 22.70-23.69 / >23.69
  const t = sex === "male"
    ? { safe: 23.20, warning: 24.08 }
    : { safe: 22.70, warning: 23.69 };
  let tier: Tier = "safe";
  if (al > t.warning) tier = "intervention";
  else if (al >= t.safe) tier = "warning";
  return { tier, ...t };
}

function classifyAlCr(ratio: number): Tier {
  // <3.00 safe / 3.00-3.03 warning / >3.035 intervention (myopia)
  if (ratio > 3.035) return "intervention";
  if (ratio >= 3.00) return "warning";
  return "safe";
}

function classifyGrowth(rate: number): Tier {
  // <0.15 safe / 0.16-0.25 warning / ≥0.30 intervention. >0.33 = high risk khởi phát
  if (rate >= 0.30) return "intervention";
  if (rate > 0.15) return "warning";
  return "safe";
}

function classifySer(ser: number, age: number): Tier {
  // Hyperopic reserve – peaks at 6-7y. Beyond 8y the bar drops.
  if (age <= 7) {
    if (ser <= -0.50) return "intervention";
    if (ser <= 0.75) return "warning";
    return "safe";
  }
  if (ser <= -0.50) return "intervention";
  if (ser <= 0.00) return "warning";
  return "safe";
}

function buildRecommendations(
  overall: Tier,
  input: ClinicalInput,
  alTier: Tier,
  growthTier: Tier | null,
  envRisk: number | null,
  lang: Lang,
): ClinicalRecommendation[] {
  const T = lang === "en" ? EN_REC : VI_REC;
  const out: ClinicalRecommendation[] = [];
  const { age, axialLength, numMyopicParents, outdoorHoursPerDay } = input;

  out.push({ key: "outdoor", ...T.outdoor, severity: "safe" });

  if (overall !== "safe") {
    out.push({ key: "near_work", ...T.near_work, severity: "warning" });
  }

  if (overall === "warning") {
    out.push({ key: "dims", ...T.dims, severity: "warning" });
    out.push({ key: "monitor_3m", ...T.monitor_3m, severity: "warning" });
  }

  if (overall === "intervention") {
    out.push({ key: "atropine", ...T.atropine, severity: "intervention" });
    out.push({ key: "dims", ...T.dims, severity: "intervention" });
    out.push({ key: "monitor_3m", ...T.monitor_3m, severity: "intervention" });
  }

  // Combined therapy trigger: early onset (<8y) or initial AL > 25mm
  if ((age < 8 || axialLength > 25) && overall !== "safe") {
    out.push({ key: "combined", ...T.combined, severity: "intervention" });
  }

  // Genetic loading
  if (numMyopicParents === 2 && overall !== "intervention") {
    out.push({ key: "genetic", ...T.genetic, severity: "warning" });
  }

  // Environmental nudge
  if (outdoorHoursPerDay !== undefined && outdoorHoursPerDay < 2) {
    out.push({ key: "outdoor_low", ...T.outdoor_low, severity: "warning" });
  }
  if (envRisk !== null && envRisk > 0) {
    out.push({ key: "screen_time", ...T.screen_time, severity: "warning" });
  }

  if (overall === "safe") {
    out.push({ key: "monitor_6m", ...T.monitor_6m, severity: "safe" });
  }

  return out;
}

const VI_REC = {
  outdoor: { title: "Hoạt động ngoài trời", desc: "Đảm bảo trẻ ngoài trời ≥ 2 giờ/ngày – yếu tố bảo vệ mạnh nhất (Beta -0.289 tại VN)." },
  near_work: { title: "Giảm thời gian nhìn gần", desc: "Quy tắc 20-20-20: mỗi 20 phút nghỉ 20 giây nhìn xa 6 m." },
  dims: { title: "Kính defocus DIMS/HAL", desc: "Kính công nghệ defocus (MiyoSmart) làm chậm trục nhãn cầu, theo dõi 8 năm không rebound." },
  atropine: { title: "Atropine 0.05%", desc: "Nồng độ hiệu quả nhất theo LAMP Phase 4: kéo dài AL chỉ 0.51 ± 0.34 mm/5 năm." },
  monitor_3m: { title: "Theo dõi mỗi 3-4 tháng", desc: "Đo lại AL & SER mỗi quý để bắt kịp tiến triển." },
  monitor_6m: { title: "Khám định kỳ", desc: "Khám mắt mỗi 6 tháng để theo dõi AL và khúc xạ." },
  combined: { title: "Phác đồ phối hợp", desc: "Khởi phát sớm (<8 tuổi) hoặc AL > 25 mm: phối hợp Atropine 0.05% + DIMS ngay từ đầu." },
  genetic: { title: "Yếu tố di truyền cao", desc: "Cả 2 bố mẹ cận thị – cân nhắc can thiệp dự phòng sớm dù chưa đạt ngưỡng cận thị." },
  outdoor_low: { title: "Tăng giờ ngoài trời", desc: "Hiện tại < 2 giờ/ngày – cần tăng ngay để giảm rủi ro tiến triển." },
  screen_time: { title: "Hạn chế màn hình", desc: "Thời gian dùng máy tính cao (Beta +0.208) – giảm tải nhìn gần và cho mắt nghỉ." },
};

const EN_REC = {
  outdoor: { title: "Outdoor activity", desc: "Ensure ≥ 2 hours/day outdoors – strongest protective factor (Vietnam Beta -0.289)." },
  near_work: { title: "Reduce near work", desc: "Apply the 20-20-20 rule: every 20 min, 20 sec break looking 6 m away." },
  dims: { title: "DIMS/HAL defocus lenses", desc: "Defocus spectacles (MiyoSmart) slow axial elongation – 8-year data show no rebound." },
  atropine: { title: "Low-dose Atropine 0.05%", desc: "Most effective concentration per LAMP Phase 4: only 0.51 ± 0.34 mm AL growth over 5 years." },
  monitor_3m: { title: "Follow-up every 3-4 months", desc: "Re-measure AL & SER quarterly to catch progression early." },
  monitor_6m: { title: "Routine check-up", desc: "Eye exam every 6 months to monitor AL and refraction." },
  combined: { title: "Combined therapy", desc: "Early onset (<8 yrs) or AL > 25 mm: combine Atropine 0.05% + DIMS from the start." },
  genetic: { title: "High genetic load", desc: "Both parents myopic – consider early preventive intervention even before myopia threshold." },
  outdoor_low: { title: "Increase outdoor time", desc: "Currently < 2 hr/day – increase immediately to lower progression risk." },
  screen_time: { title: "Limit screen time", desc: "High computer use (Beta +0.208) – reduce near-work load and rest the eyes." },
};

export function calculateClinical(input: ClinicalInput): ClinicalResult {
  const lang: Lang = input.lang === "en" ? "en" : "vi";
  const { age, sex, ser, axialLength, numMyopicParents, cornealRadius, prevAxialLength, monthsSincePrev, computerHoursPerDay, outdoorHoursPerDay } = input;

  if (age < 6 || age > 15) throw new Error(lang === "en" ? `Age must be 6-15 (got ${age})` : `Tuổi phải từ 6 đến 15 (nhận: ${age})`);
  if (![0, 1, 2].includes(numMyopicParents)) throw new Error(lang === "en" ? "Number of myopic parents must be 0, 1, or 2" : "Số bố mẹ cận thị phải là 0, 1 hoặc 2");
  if (sex !== "male" && sex !== "female") throw new Error(lang === "en" ? "Sex must be male or female" : "Giới tính phải là male hoặc female");
  if (axialLength < 18 || axialLength > 32) throw new Error(lang === "en" ? `Invalid axial length: ${axialLength} mm` : `Trục nhãn cầu không hợp lệ: ${axialLength} mm`);

  const al = classifyAl(axialLength, sex);

  let alCrRatio: number | null = null;
  let alcrTier: Tier | null = null;
  if (cornealRadius && cornealRadius > 0) {
    alCrRatio = axialLength / cornealRadius;
    alcrTier = classifyAlCr(alCrRatio);
  }

  let alGrowthPerYear: number | null = null;
  let growthTier: Tier | null = null;
  if (prevAxialLength && monthsSincePrev && monthsSincePrev > 0) {
    alGrowthPerYear = ((axialLength - prevAxialLength) / monthsSincePrev) * 12;
    growthTier = classifyGrowth(alGrowthPerYear);
  }

  const serTier = classifySer(ser, age);

  let envRiskScore: number | null = null;
  if (computerHoursPerDay !== undefined || outdoorHoursPerDay !== undefined) {
    const cpu = computerHoursPerDay ?? 0;
    const out = outdoorHoursPerDay ?? 0;
    envRiskScore = 0.208 * cpu + -0.289 * out;
  }

  const overallTier = tierMax(al.tier, alcrTier, growthTier, serTier);
  const [overallLabel, overallDescription] = LABELS[lang][overallTier];

  const recommendations = buildRecommendations(overallTier, input, al.tier, growthTier, envRiskScore, lang);

  return {
    age,
    sex,
    alCrRatio,
    alGrowthPerYear,
    envRiskScore,
    alTier: al.tier,
    alcrTier,
    growthTier,
    serTier,
    overallTier,
    overallLabel,
    overallDescription,
    recommendations,
    thresholds: {
      al: { safe: al.safe, warning: al.warning },
      alcr: { safe: 3.00, intervention: 3.035 },
      growth: { safe: 0.15, intervention: 0.30 },
    },
  };
}
