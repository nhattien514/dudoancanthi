/**
 * PreMO (Predicting Myopia Onset) Risk Indicator Engine
 *
 * Based on: "Cross-population validation of the PreMO risk indicator for
 * predicting myopia onset in children" - Fulton et al. (2025)
 * Ophthalmic and Physiological Optics, 45(1), 89-99.
 * DOI: 10.1111/opo.13416
 */

// ==================== Types ====================

export enum RiskLevel {
  NO_RISK = "no_risk",
  LOW = "low",
  MODERATE = "moderate",
  HIGH = "high",
}

export type Lang = "vi" | "en";

export interface PreMOResult {
  totalScore: number;
  maxScore: number;
  riskLevel: RiskLevel;
  riskLabel: string;
  riskDescription: string;
  parentalScore: number;
  serScore: number;
  alScore: number;
  ageGroup: string;
  predictedOnset: string;
  sensitivity: number;
  specificity: number;
  auc: number;
}

export interface PreMOInput {
  age: number;
  ser: number;
  axialLength: number;
  numMyopicParents: number;
  lang?: Lang;
}

// ==================== I18N Labels ====================

const RISK_LABELS: Record<Lang, Record<RiskLevel, [string, string]>> = {
  vi: {
    [RiskLevel.NO_RISK]: ["Không có nguy cơ", "Trẻ có khả năng duy trì thị lực bình thường (chính thị)."],
    [RiskLevel.LOW]: ["Nguy cơ thấp", "Trẻ có khả năng bị cận thị trước 16 tuổi."],
    [RiskLevel.MODERATE]: ["Nguy cơ trung bình", "Trẻ có khả năng bị cận thị trước 13 tuổi."],
    [RiskLevel.HIGH]: ["Nguy cơ cao", "Trẻ có khả năng bị cận thị trước 10 tuổi."],
  },
  en: {
    [RiskLevel.NO_RISK]: ["No risk", "The child is likely to remain emmetropic (normal vision)."],
    [RiskLevel.LOW]: ["Low risk", "The child is likely to develop myopia before age 16."],
    [RiskLevel.MODERATE]: ["Moderate risk", "The child is likely to develop myopia before age 13."],
    [RiskLevel.HIGH]: ["High risk", "The child is likely to develop myopia before age 10."],
  },
};

const ONSET_LABELS: Record<Lang, Record<string, string>> = {
  vi: {
    no_risk: "Không có nguy cơ cận thị",
    low: "Có thể cận thị trước 16 tuổi",
    moderate: "Có thể cận thị trước 13 tuổi",
    high: "Có thể cận thị trước 10 tuổi",
  },
  en: {
    no_risk: "No risk of myopia",
    low: "May develop myopia before age 16",
    moderate: "May develop myopia before age 13",
    high: "May develop myopia before age 10",
  },
};

const ERROR_MESSAGES: Record<Lang, Record<string, string>> = {
  vi: {
    age: "Tuổi phải từ 6 đến 10 (nhận được: {age})",
    parents: "Số bố mẹ bị cận thị phải là 0, 1 hoặc 2",
    ser: "SER phải > -0.50 D (trẻ chưa bị cận thị). PreMO chỉ áp dụng cho trẻ chưa cận.",
    al: "Trục nhãn cầu không hợp lệ: {al} mm",
  },
  en: {
    age: "Age must be between 6 and 10 (received: {age})",
    parents: "Number of myopic parents must be 0, 1, or 2",
    ser: "SER must be > -0.50 D (non-myopic child). PreMO only applies to non-myopic children.",
    al: "Invalid axial length: {al} mm",
  },
};

// ==================== Scoring Functions (Table 1a: Ages 6-8) ====================

function scoreParentalMyopia68(numMyopicParents: number): number {
  if (numMyopicParents === 0) return 0;
  if (numMyopicParents === 1) return 2;
  return 3;
}

function scoreSer68(ser: number): number {
  if (ser > 1.00) return 0;
  if (ser >= 0.75 && ser <= 1.00) return 2;
  return 3;
}

function scoreAl68(al: number): number {
  if (al < 22.94) return 0;
  if (al >= 22.94 && al <= 23.11) return 1;
  if (al >= 23.12 && al <= 23.18) return 2;
  return 3;
}

// ==================== Scoring Functions (Table 1b: Ages 9-10) ====================

function scoreParentalMyopia910(numMyopicParents: number): number {
  if (numMyopicParents === 0) return 0;
  if (numMyopicParents === 1) return 1;
  return 2;
}

function scoreSer910(ser: number): number {
  if (ser > 0.875) return 0;
  if (ser >= 0.375 && ser <= 0.875) return 1;
  return 2;
}

function scoreAl910(al: number): number {
  if (al < 23.33) return 0;
  if (al >= 23.33 && al <= 23.61) return 1;
  return 2;
}

// ==================== Classification ====================

function classifyRisk(score: number, lang: Lang): { level: RiskLevel; label: string; description: string } {
  let level: RiskLevel;
  if (score === 0) level = RiskLevel.NO_RISK;
  else if (score <= 3) level = RiskLevel.LOW;
  else if (score <= 6) level = RiskLevel.MODERATE;
  else level = RiskLevel.HIGH;

  const [label, description] = RISK_LABELS[lang][level];
  return { level, label, description };
}

function getValidationMetrics(ageGroup: string): { sensitivity: number; specificity: number; auc: number } {
  if (ageGroup === "6-8") {
    return { sensitivity: 0.97, specificity: 0.96, auc: 0.996 };
  }
  return { sensitivity: 0.90, specificity: 0.72, auc: 0.843 };
}

// ==================== Main Calculation ====================

export function calculatePremo(input: PreMOInput): PreMOResult {
  const { age, ser, axialLength, numMyopicParents, lang = "vi" } = input;
  const msgs = ERROR_MESSAGES[lang];

  if (age < 6 || age > 10) {
    throw new Error(msgs.age.replace("{age}", String(age)));
  }
  if (![0, 1, 2].includes(numMyopicParents)) {
    throw new Error(msgs.parents);
  }
  if (ser <= -0.50) {
    throw new Error(msgs.ser);
  }
  if (axialLength < 19.0 || axialLength > 28.0) {
    throw new Error(msgs.al.replace("{al}", String(axialLength)));
  }

  let ageGroup: string;
  let parentalScore: number;
  let serScore: number;
  let alScore: number;
  let maxScore: number;

  if (age < 9) {
    ageGroup = "6-8";
    parentalScore = scoreParentalMyopia68(numMyopicParents);
    serScore = scoreSer68(ser);
    alScore = scoreAl68(axialLength);
    maxScore = 9;
  } else {
    ageGroup = "9-10";
    parentalScore = scoreParentalMyopia910(numMyopicParents);
    serScore = scoreSer910(ser);
    alScore = scoreAl910(axialLength);
    maxScore = 6;
  }

  const totalScore = parentalScore + serScore + alScore;
  const { level, label, description } = classifyRisk(totalScore, lang);
  const metrics = getValidationMetrics(ageGroup);
  const onsetMap = ONSET_LABELS[lang];
  const predictedOnset = onsetMap[level] || "";

  return {
    totalScore,
    maxScore,
    riskLevel: level,
    riskLabel: label,
    riskDescription: description,
    parentalScore,
    serScore,
    alScore,
    ageGroup,
    predictedOnset,
    sensitivity: metrics.sensitivity,
    specificity: metrics.specificity,
    auc: metrics.auc,
  };
}
