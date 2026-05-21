import { db } from '@/lib/db';

export interface GradeInfo {
  label: string;
  labelEn: string | null;
  color: string;
  passMark: boolean;
  minScore: number;
  maxScore: number;
}

const DEFAULT_GRADES: GradeInfo[] = [
  { label: 'ممتاز', labelEn: 'Excellent', color: '#22c55e', passMark: true, minScore: 90, maxScore: 100 },
  { label: 'جيد جداً', labelEn: 'Very Good', color: '#3b82f6', passMark: true, minScore: 80, maxScore: 89.9 },
  { label: 'جيد', labelEn: 'Good', color: '#f59e0b', passMark: true, minScore: 70, maxScore: 79.9 },
  { label: 'مقبول', labelEn: 'Acceptable', color: '#f97316', passMark: true, minScore: 60, maxScore: 69.9 },
  { label: 'راسب', labelEn: 'Fail', color: '#ef4444', passMark: false, minScore: 0, maxScore: 59.9 },
];

let cachedGrades: GradeInfo[] | null = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

export async function getGradingScale(): Promise<GradeInfo[]> {
  const now = Date.now();
  if (cachedGrades && now - cacheTime < CACHE_TTL) return cachedGrades;

  try {
    const scale = await db.gradingScale.findMany({ orderBy: { orderIndex: 'asc' } });
    if (scale.length > 0) {
      cachedGrades = scale.map(g => ({
        label: g.gradeLabel,
        labelEn: g.gradeEn,
        color: g.color || '#6b7280',
        passMark: g.passMark,
        minScore: g.minScore,
        maxScore: g.maxScore,
      }));
    } else {
      cachedGrades = DEFAULT_GRADES;
    }
    cacheTime = now;
    return cachedGrades;
  } catch {
    return DEFAULT_GRADES;
  }
}

export async function getGradeInfo(percentage: number): Promise<GradeInfo> {
  const scale = await getGradingScale();
  return scale.find(g => percentage >= g.minScore && percentage <= g.maxScore) || scale[scale.length - 1];
}

export function getGradeColor(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 80) return '#3b82f6';
  if (pct >= 70) return '#f59e0b';
  if (pct >= 60) return '#f97316';
  return '#ef4444';
}

export function getGradeLabel(pct: number): string {
  if (pct >= 90) return 'ممتاز';
  if (pct >= 80) return 'جيد جداً';
  if (pct >= 70) return 'جيد';
  if (pct >= 60) return 'مقبول';
  return 'راسب';
}
