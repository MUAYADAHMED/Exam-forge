'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BarChart3,
  Download,
  FileSpreadsheet,
  Users,
  Trophy,
  BookOpen,
  Loader2,
  GraduationCap,
  Target,
  PieChart as PieChartIcon,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Crown,
  AlertOctagon,
  UserX,
  ArrowDownUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { toast } from 'sonner';

// ─── Types ───
interface AnalysisData {
  average: number;
  totalStudents: number;
  excellent: number;
  good: number;
  fair: number;
  poor: number;
  passRate: number;
  topStudent: { name: string; avgScore: number };
  weakestSubject: { subject: string; avgScore: number };
  classComparison: ClassComparisonItem[];
  results: any[];
}

interface ClassComparisonItem {
  sectionId: string;
  sectionName: string;
  grade: string;
  studentCount: number;
  avgScore: number;
  passRate: number;
  totalResults: number;
}

interface QuestionStat {
  id: string;
  questionText: string;
  type: string;
  topic: string;
  difficulty: string;
  subject: string;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  totalCount: number;
  examTitle: string;
  correctAnswer: string;
  correctRate: number;
  wrongRate: number;
  unansweredRate: number;
}

interface QuestionStatsResponse {
  summary: {
    totalQuestions: number;
    avgCorrectRate: number;
    easyAvg: number;
    mediumAvg: number;
    hardAvg: number;
    totalResults: number;
    subjects: string[];
  };
  mostCorrect: QuestionStat[];
  mostWrong: QuestionStat[];
  allStats: QuestionStat[];
}

// ─── Constants ───
const GRADE_COLORS = {
  excellent: '#22c55e',
  veryGood: '#3b82f6',
  good: '#f59e0b',
  acceptable: '#f97316',
  fail: '#ef4444',
};

const CHART_COLORS = ['#4f46e5', '#3b82f6', '#f59e0b', '#22c55e', '#8b5cf6', '#ef4444', '#ec4899', '#818cf8'];

// ─── Helpers ───
function getScoreColor(score: number): string {
  if (score >= 90) return GRADE_COLORS.excellent;
  if (score >= 80) return GRADE_COLORS.veryGood;
  if (score >= 70) return GRADE_COLORS.good;
  if (score >= 60) return GRADE_COLORS.acceptable;
  return GRADE_COLORS.fail;
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'ممتاز';
  if (score >= 80) return 'جيد جداً';
  if (score >= 70) return 'جيد';
  if (score >= 60) return 'مقبول';
  return 'راسب';
}

function getStrengthLabel(rate: number): { label: string; color: string; bgColor: string } {
  if (rate >= 80) return { label: 'قوي', color: 'text-green-700 dark:text-green-400', bgColor: 'bg-green-100 border-green-300 dark:bg-green-900/30 dark:border-green-800' };
  if (rate >= 50) return { label: 'متوسط', color: 'text-amber-700 dark:text-amber-400', bgColor: 'bg-amber-100 border-amber-300 dark:bg-amber-900/30 dark:border-amber-800' };
  return { label: 'ضعيف', color: 'text-red-700 dark:text-red-400', bgColor: 'bg-red-100 border-red-300 dark:bg-red-900/30 dark:border-red-800' };
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right" dir="rtl">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}%
        </p>
      ))}
    </div>
  );
}

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

// ─── Loading Component ───
function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <span className="text-gray-500">جاري تحميل البيانات...</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-28 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-80 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
        <div className="h-80 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
      </div>
    </div>
  );
}

// ─── Empty State ───
function EmptyState({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center py-16 text-gray-400"
    >
      <BarChart3 className="w-16 h-16 mb-4 opacity-30" />
      <p className="text-lg">{message}</p>
    </motion.div>
  );
}

// ============================================
// Tab 1: General Analysis
// ============================================
function GeneralAnalysisTab({ data, results }: { data: AnalysisData; results: any[] }) {
  const gradeDistribution = [
    { name: 'ممتاز (90%+)', value: data.excellent, color: GRADE_COLORS.excellent },
    { name: 'جيد جداً (75-89%)', value: data.good, color: GRADE_COLORS.veryGood },
    { name: 'جيد (60-74%)', value: data.fair, color: GRADE_COLORS.good },
    { name: 'ضعيف (<60%)', value: data.poor, color: GRADE_COLORS.fail },
  ].filter(d => d.value > 0);

  const barData = [
    { name: 'المتوسط', value: data.average, fill: '#4f46e5' },
    { name: 'ممتاز', value: data.totalStudents > 0 ? (data.excellent / data.totalStudents) * 100 : 0, fill: GRADE_COLORS.excellent },
    { name: 'جيد جداً', value: data.totalStudents > 0 ? (data.good / data.totalStudents) * 100 : 0, fill: GRADE_COLORS.veryGood },
    { name: 'جيد', value: data.totalStudents > 0 ? (data.fair / data.totalStudents) * 100 : 0, fill: GRADE_COLORS.good },
    { name: 'ضعيف', value: data.totalStudents > 0 ? (data.poor / data.totalStudents) * 100 : 0, fill: GRADE_COLORS.fail },
  ];

  // ─── Subject Analysis ───
  const subjectData = useMemo(() => {
    const subjectMap: Record<string, { total: number; count: number }> = {};
    results.forEach((r: any) => {
      const subject = r.subject || r.examTitle || 'غير محدد';
      if (r.percentage != null) {
        if (!subjectMap[subject]) subjectMap[subject] = { total: 0, count: 0 };
        subjectMap[subject].total += r.percentage;
        subjectMap[subject].count++;
      }
    });
    return Object.entries(subjectMap)
      .map(([subject, d]) => ({
        subject,
        avg: Math.round(d.total / d.count * 10) / 10,
        count: d.count,
        isWeak: (d.total / d.count) < 60,
      }))
      .sort((a, b) => a.avg - b.avg);
  }, [results]);

  // ─── Students at Risk ───
  const atRiskStudents = useMemo(() => {
    const studentMap: Record<string, { total: number; count: number }> = {};
    results.forEach((r: any) => {
      const name = r.studentName;
      if (!name) return;
      if (!studentMap[name]) studentMap[name] = { total: 0, count: 0 };
      studentMap[name].total += (r.percentage || 0);
      studentMap[name].count++;
    });
    return Object.entries(studentMap)
      .map(([name, d]) => ({
        name,
        avg: d.count > 0 ? Math.round(d.total / d.count * 10) / 10 : 0,
        examCount: d.count,
      }))
      .filter(s => s.avg < 60)
      .sort((a, b) => a.avg - b.avg);
  }, [results]);

  // ─── Gap Analysis: Highest vs Lowest ───
  const gapAnalysis = useMemo(() => {
    const studentAvgs = Object.entries(
      results.reduce<Record<string, { total: number; count: number }>>((map, r: any) => {
        const name = r.studentName;
        if (!name) return map;
        if (!map[name]) map[name] = { total: 0, count: 0 };
        map[name].total += (r.percentage || 0);
        map[name].count++;
        return map;
      }, {})
    ).map(([name, d]) => ({
      name,
      avg: d.count > 0 ? Math.round(d.total / d.count * 10) / 10 : 0,
      count: d.count,
    })).sort((a, b) => b.avg - a.avg);

    if (studentAvgs.length === 0) return null;
    return {
      highest: studentAvgs[0],
      lowest: studentAvgs[studentAvgs.length - 1],
      gap: studentAvgs[0].avg - studentAvgs[studentAvgs.length - 1].avg,
      totalStudents: studentAvgs.length,
    };
  }, [results]);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { icon: FileSpreadsheet, label: 'اختبار مصحح', value: data.totalStudents, color: 'from-indigo-50 to-blue-50 dark:from-indigo-950/30 dark:to-blue-950/30', iconColor: 'text-indigo-600 dark:text-indigo-400', valueColor: 'text-indigo-700 dark:text-indigo-300', subColor: 'text-indigo-500 dark:text-indigo-400' },
          { icon: TrendingUp, label: 'متوسط الدرجات', value: `${data.average}%`, color: 'from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30', iconColor: 'text-blue-600 dark:text-blue-400', valueColor: 'text-blue-700 dark:text-blue-300', subColor: 'text-blue-500 dark:text-blue-400', trend: data.average >= 70 ? 'up' : 'down' },
          { icon: CheckCircle2, label: 'نسبة النجاح', value: `${data.passRate}%`, color: 'from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30', iconColor: 'text-emerald-600 dark:text-emerald-400', valueColor: 'text-emerald-700 dark:text-emerald-300', subColor: 'text-emerald-500 dark:text-emerald-400', progress: data.passRate },
          { icon: Crown, label: 'الأفضل', value: data.topStudent.name, color: 'from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30', iconColor: 'text-amber-600 dark:text-amber-400', valueColor: 'text-amber-700 dark:text-amber-300', subColor: 'text-amber-500 dark:text-amber-400', sub: `${data.topStudent.avgScore}% متوسط` },
          { icon: AlertOctagon, label: 'الأضعف', value: data.weakestSubject.subject, color: 'from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30', iconColor: 'text-red-500 dark:text-red-400', valueColor: 'text-red-600 dark:text-red-300', subColor: 'text-red-400 dark:text-red-500', sub: `${data.weakestSubject.avgScore}% متوسط` },
        ].map((card, i) => (
          <motion.div key={i} {...fadeInUp} transition={{ delay: i * 0.05 }}>
            <Card className={`border-0 shadow-sm bg-gradient-to-br ${card.color} h-full`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <card.icon className={`w-5 h-5 ${card.iconColor}`} />
                  <span className={`text-xs ${card.subColor} font-medium`}>{card.label}</span>
                </div>
                {card.trend && (
                  <div className="flex items-end gap-1">
                    <div className={`text-2xl font-bold ${card.valueColor}`}>{card.value}</div>
                    {card.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-green-500 mb-1" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-500 mb-1" />
                    )}
                  </div>
                )}
                {!card.trend && (
                  <div className={`text-2xl font-bold ${card.valueColor} truncate`} title={String(card.value)}>
                    {card.value}
                  </div>
                )}
                {card.progress && <Progress value={card.progress} className="mt-2 h-1.5" />}
                {card.sub && <div className={`text-xs ${card.subColor} mt-1`}>{card.sub}</div>}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div {...fadeInUp} transition={{ delay: 0.25 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                توزيع الدرجات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={75} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={20}>
                      {barData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...fadeInUp} transition={{ delay: 0.3 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                توزيع التقديرات
              </CardTitle>
            </CardHeader>
            <CardContent>
              {gradeDistribution.length > 0 ? (
                <div className="h-64 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={gradeDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                      >
                        {gradeDistribution.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400">
                  لا توجد بيانات كافية
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Weak Subject Identification ─── */}
      {subjectData.filter(s => s.isWeak).length > 0 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.35 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
                مواد تحتاج تحسين
                <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs mr-auto">
                  {subjectData.filter(s => s.isWeak).length} مادة
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {subjectData.filter(s => s.isWeak).map((subj, i) => (
                  <motion.div
                    key={subj.subject}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                  >
                    <div className="p-4 rounded-xl border border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-red-700 dark:text-red-300 text-sm">{subj.subject}</h4>
                        <span className="text-lg font-bold text-red-600 dark:text-red-400">{subj.avg}%</span>
                      </div>
                      <Progress value={subj.avg} className="h-2 mb-2" />
                      <p className="text-xs text-red-600 dark:text-red-400">
                        📝 {subj.count} نتيجة — يُنصح بعقد حصص تقوية ومراجعة الأسئلة
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Gap Analysis: Highest vs Lowest + Students at Risk ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gap Analysis Card */}
        {gapAnalysis && (
          <motion.div {...fadeInUp} transition={{ delay: 0.4 }}>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/20 dark:to-purple-950/20">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <ArrowDownUp className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                  <h3 className="font-bold text-violet-800 dark:text-violet-300">تحليل الفجوة</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-green-100/50 dark:bg-green-900/20">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-green-600 dark:text-green-400" />
                      <span className="text-sm font-medium text-green-700 dark:text-green-300 truncate max-w-48" title={gapAnalysis.highest.name}>{gapAnalysis.highest.name}</span>
                    </div>
                    <span className="font-bold text-green-600 dark:text-green-400">{gapAnalysis.highest.avg}%</span>
                  </div>
                  <div className="flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-violet-700 dark:text-violet-300">{gapAnalysis.gap.toFixed(1)}%</div>
                      <div className="text-xs text-violet-500 dark:text-violet-400">الفجوة</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-red-100/50 dark:bg-red-900/20">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-red-500 dark:text-red-400" />
                      <span className="text-sm font-medium text-red-600 dark:text-red-300 truncate max-w-48" title={gapAnalysis.lowest.name}>{gapAnalysis.lowest.name}</span>
                    </div>
                    <span className="font-bold text-red-500 dark:text-red-400">{gapAnalysis.lowest.avg}%</span>
                  </div>
                  <div className="text-xs text-violet-600 dark:text-violet-400 text-center">
                    إجمالي {gapAnalysis.totalStudents} طالب في التحليل
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Students at Risk */}
        <motion.div {...fadeInUp} transition={{ delay: 0.45 }}>
          <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <UserX className="w-5 h-5 text-red-500 dark:text-red-400" />
                  <h3 className="font-bold text-red-700 dark:text-red-300">طلاب بحاجة لدعم</h3>
                </div>
                <Badge className="bg-red-200 text-red-800 dark:bg-red-800 dark:text-red-200 text-xs">
                  {atRiskStudents.length} طالب
                </Badge>
              </div>
              {atRiskStudents.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-400" />
                  <p className="text-sm text-green-600 dark:text-green-400">لا يوجد طلاب في منطقة الخطر</p>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {atRiskStudents.slice(0, 10).map((s, i) => (
                    <div key={s.name} className="flex items-center justify-between p-2.5 rounded-lg bg-white/50 dark:bg-gray-900/50">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-xs font-bold text-red-600 dark:text-red-400">{i + 1}</span>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate max-w-40" title={s.name}>{s.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-400">{s.examCount} اختبار</span>
                        <span className="font-bold text-sm text-red-600 dark:text-red-400">{s.avg}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recommendations */}
      {data.poor > 0 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.5 }}>
          <Card className="border border-amber-200 dark:border-amber-800 bg-gradient-to-l from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-amber-800 dark:text-amber-300 mb-2">توصيات التحسين</h3>
                  <ul className="text-sm text-amber-700 dark:text-amber-400 space-y-1.5">
                    <li className="flex items-start gap-2">
                      <span className="text-amber-400 mt-1">•</span>
                      <span>{data.poor} طالب بحاجة لدعم إضافي (أقل من 60%)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-amber-400 mt-1">•</span>
                      <span>يُنصح بعقد حصص تقوية للمواضيع ذات الأداء المنخفض</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-amber-400 mt-1">•</span>
                      <span>مراجعة أسئلة الفهم التي حصلت على أعلى نسبة خطأ</span>
                    </li>
                    {data.average < 70 && (
                      <li className="flex items-start gap-2">
                        <span className="text-amber-400 mt-1">•</span>
                        <span>المتوسط العام منخفض ({data.average}%) — يُنصح بمراجعة مستوى الأسئلة</span>
                      </li>
                    )}
                    {data.weakestSubject.avgScore > 0 && data.weakestSubject.avgScore < 60 && (
                      <li className="flex items-start gap-2">
                        <span className="text-amber-400 mt-1">•</span>
                        <span>مادة {data.weakestSubject.subject} هي الأضعف ({data.weakestSubject.avgScore}%) — تحتاج اهتمام عاجل</span>
                      </li>
                    )}
                    {atRiskStudents.length > 0 && (
                      <li className="flex items-start gap-2">
                        <span className="text-amber-400 mt-1">•</span>
                        <span>{atRiskStudents.length} طالب في منطقة الخطر — يجب التواصل مع أولياء الأمور</span>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

// ============================================
// Tab 2: Class Comparison
// ============================================
function ClassComparisonTab({ data, results }: { data: AnalysisData; results: any[] }) {
  if (!data.classComparison || data.classComparison.length === 0) {
    return <EmptyState message="لا توجد بيانات لمقارنة الفصول — تأكد من ربط الطلاب بالفصول" />;
  }

  const sorted = [...data.classComparison].sort((a, b) => b.avgScore - a.avgScore);
  const bestSection = sorted[0];
  const worstSection = sorted[sorted.length - 1];

  // ─── Performance Trend Over Time ───
  const performanceTrend = useMemo(() => {
    if (sorted.length === 0 || results.length === 0) return [];

    // Group results by month
    const monthMap: Record<string, Record<string, { total: number; count: number }>> = {};
    results.forEach((r: any) => {
      if (!r.percentage || !r.studentName) return;
      const date = new Date(r.createdAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = new Date(r.createdAt).toLocaleDateString('ar-SA', { month: 'short', year: '2-digit' });

      // Find section for this student
      const section = sorted.find(s => {
        return results.some((res: any) => {
          if (res.studentName !== r.studentName) return false;
          const resDate = new Date(res.createdAt);
          const resMonthKey = `${resDate.getFullYear()}-${String(resDate.getMonth() + 1).padStart(2, '0')}`;
          return resMonthKey === monthKey;
        });
      });

      if (!monthMap[monthKey]) monthMap[monthKey] = {};
      if (!monthMap[monthKey][monthLabel]) monthMap[monthKey][monthLabel] = { total: 0, count: 0 };
      monthMap[monthKey][monthLabel].total += r.percentage;
      monthMap[monthKey][monthLabel].count++;
    });

    // Simpler approach: monthly average for all results
    const monthlyData: Record<string, { total: number; count: number }> = {};
    results.forEach((r: any) => {
      if (!r.percentage) return;
      const date = new Date(r.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyData[key]) monthlyData[key] = { total: 0, count: 0 };
      monthlyData[key].total += r.percentage;
      monthlyData[key].count++;
    });

    return Object.entries(monthlyData)
      .map(([key, d]) => ({
        name: new Date(key + '-01').toLocaleDateString('ar-SA', { month: 'short', year: '2-digit' }),
        المتوسط: d.count > 0 ? Math.round(d.total / d.count * 10) / 10 : 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [results, sorted]);

  return (
    <div className="space-y-6">
      {/* Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <motion.div {...fadeInUp} transition={{ delay: 0.05 }}>
          <Card className="border-0 shadow-sm bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <div className="text-xs text-green-500 dark:text-green-400 font-medium">أفضل فصل</div>
                  <div className="text-lg font-bold text-green-700 dark:text-green-300">{bestSection.sectionName}</div>
                  <div className="text-sm text-green-600 dark:text-green-400">{bestSection.avgScore}% متوسط</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...fadeInUp} transition={{ delay: 0.1 }}>
          <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
                </div>
                <div>
                  <div className="text-xs text-red-400 dark:text-red-500 font-medium">أضعف فصل</div>
                  <div className="text-lg font-bold text-red-600 dark:text-red-300">{worstSection.sectionName}</div>
                  <div className="text-sm text-red-500 dark:text-red-400">{worstSection.avgScore}% متوسط</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bar Chart - Class Comparison */}
      <motion.div {...fadeInUp} transition={{ delay: 0.15 }}>
        <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              مقارنة متوسطات الفصول
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sorted.map(s => ({ name: s.sectionName, متوسط: s.avgScore }))} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="متوسط" name="المتوسط" radius={[0, 6, 6, 0]} barSize={24}>
                    {sorted.map((entry, i) => (
                      <Cell key={i} fill={getScoreColor(entry.avgScore)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Performance Trend Line Chart */}
      {performanceTrend.length > 1 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.2 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                اتجاه الأداء عبر الوقت
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={performanceTrend} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="المتوسط"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#4f46e5' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Class Comparison Table */}
      <motion.div {...fadeInUp} transition={{ delay: 0.25 }}>
        <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              جدول مقارنة الفصول
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto rounded-lg border dark:border-gray-800">
              <Table>
                <TableHeader className="sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
                  <TableRow>
                    <TableHead className="text-right text-xs font-semibold">#</TableHead>
                    <TableHead className="text-right text-xs font-semibold">الفصل</TableHead>
                    <TableHead className="text-center text-xs font-semibold">الطلاب</TableHead>
                    <TableHead className="text-center text-xs font-semibold">النتائج</TableHead>
                    <TableHead className="text-center text-xs font-semibold">المتوسط</TableHead>
                    <TableHead className="text-center text-xs font-semibold">نسبة النجاح</TableHead>
                    <TableHead className="text-center text-xs font-semibold">التقدير</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((section, index) => (
                    <TableRow key={section.sectionId} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50">
                      <TableCell>
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: getScoreColor(section.avgScore) }}
                        >
                          {index + 1}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium text-sm text-gray-800 dark:text-gray-200">{section.sectionName}</TableCell>
                      <TableCell className="text-center text-sm text-gray-500">{section.studentCount}</TableCell>
                      <TableCell className="text-center text-sm text-gray-500">{section.totalResults}</TableCell>
                      <TableCell className="text-center">
                        <span className="font-bold text-sm" style={{ color: getScoreColor(section.avgScore) }}>
                          {section.avgScore}%
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`font-medium text-sm ${section.passRate >= 80 ? 'text-green-600' : section.passRate >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                          {section.passRate}%
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className="text-xs font-medium"
                          style={{
                            borderColor: getScoreColor(section.avgScore) + '40',
                            color: getScoreColor(section.avgScore),
                            backgroundColor: getScoreColor(section.avgScore) + '10',
                          }}
                        >
                          {getScoreLabel(section.avgScore)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Detail Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((section, index) => (
          <motion.div
            key={section.sectionId}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.05 }}
          >
            <Card className={`border-0 shadow-sm bg-white dark:bg-gray-900 ${index === 0 ? 'ring-2 ring-green-200 dark:ring-green-800' : index === sorted.length - 1 ? 'ring-2 ring-red-200 dark:ring-red-800' : ''}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: getScoreColor(section.avgScore) }}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{section.sectionName}</div>
                      <div className="text-xs text-gray-400">{section.totalResults} نتيجة</div>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-xs font-medium"
                    style={{
                      borderColor: getScoreColor(section.avgScore) + '40',
                      color: getScoreColor(section.avgScore),
                      backgroundColor: getScoreColor(section.avgScore) + '10',
                    }}
                  >
                    {getScoreLabel(section.avgScore)}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400">المتوسط</span>
                    <span className="font-bold" style={{ color: getScoreColor(section.avgScore) }}>
                      {section.avgScore}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all duration-700"
                      style={{
                        width: `${section.avgScore}%`,
                        backgroundColor: getScoreColor(section.avgScore),
                      }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5" />
                    نسبة النجاح
                  </span>
                  <span className={`font-medium ${section.passRate >= 80 ? 'text-green-600' : section.passRate >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                    {section.passRate}%
                  </span>
                </div>

                {section.studentCount > 0 && (
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      عدد الطلاب
                    </span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{section.studentCount}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// Tab 3: Weak Topics
// ============================================
function WeakTopicsTab() {
  const [statsData, setStatsData] = useState<QuestionStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  useEffect(() => {
    fetch('/api/questions/statistics')
      .then(r => r.json())
      .then(d => {
        setStatsData(d);
        setLoading(false);
      })
      .catch(() => {
        toast.error('فشل في تحميل إحصائيات الأسئلة');
        setLoading(false);
      });
  }, []);

  const filteredStats = statsData?.allStats.filter(q =>
    subjectFilter === 'all' ? true : q.subject === subjectFilter
  ).sort((a, b) => b.wrongRate - a.wrongRate) || [];

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-12">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <span className="text-gray-500">جاري تحليل الأسئلة...</span>
      </div>
    );
  }

  if (!statsData || statsData.allStats.length === 0) {
    return <EmptyState message="لا توجد إحصائيات أسئلة متاحة — قم بتصحيح اختبارات أولاً" />;
  }

  const weakCount = statsData.allStats.filter(q => q.correctRate < 50).length;
  const mediumCount = statsData.allStats.filter(q => q.correctRate >= 50 && q.correctRate < 80).length;
  const strongCount = statsData.allStats.filter(q => q.correctRate >= 80).length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: XCircle, label: 'أسئلة ضعيفة', value: weakCount, color: 'from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30', iconColor: 'text-red-500 dark:text-red-400', valueColor: 'text-red-600 dark:text-red-300', subColor: 'text-red-400 dark:text-red-500' },
          { icon: MinusCircle, label: 'أسئلة متوسطة', value: mediumCount, color: 'from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30', iconColor: 'text-amber-500 dark:text-amber-400', valueColor: 'text-amber-600 dark:text-amber-300', subColor: 'text-amber-400 dark:text-amber-500' },
          { icon: CheckCircle2, label: 'أسئلة قوية', value: strongCount, color: 'from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30', iconColor: 'text-green-500 dark:text-green-400', valueColor: 'text-green-600 dark:text-green-300', subColor: 'text-green-400 dark:text-green-500' },
        ].map((card, i) => (
          <motion.div key={i} {...fadeInUp} transition={{ delay: i * 0.05 }}>
            <Card className={`border-0 shadow-sm bg-gradient-to-br ${card.color}`}>
              <CardContent className="p-4 text-center">
                <card.icon className={`w-5 h-5 mx-auto ${card.iconColor} mb-1`} />
                <div className={`text-2xl font-bold ${card.valueColor}`}>{card.value}</div>
                <div className={`text-xs ${card.subColor}`}>{card.label}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Filter */}
      {statsData.summary.subjects.length > 1 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.15 }}>
          <div className="flex items-center gap-3">
            <BookOpen className="w-4 h-4 text-gray-400" />
            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="تصفية حسب المادة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع المواد</SelectItem>
                {statsData.summary.subjects.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-gray-400">{filteredStats.length} سؤال</span>
          </div>
        </motion.div>
      )}

      {/* Table */}
      <motion.div {...fadeInUp} transition={{ delay: 0.2 }}>
        <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              تفاصيل الأسئلة — مرتبة من الأضعف
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[500px] overflow-y-auto rounded-lg border dark:border-gray-800">
              <Table>
                <TableHeader className="sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
                  <TableRow>
                    <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400">#</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400">نص السؤال</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400">المادة</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400">الموضوع</TableHead>
                    <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">الصحة %</TableHead>
                    <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">الخطأ %</TableHead>
                    <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStats.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-400">لا توجد نتائج</TableCell>
                    </TableRow>
                  ) : (
                    filteredStats.map((q, index) => {
                      const strength = getStrengthLabel(q.correctRate);
                      return (
                        <TableRow key={`${q.id}-${index}`} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50">
                          <TableCell className="text-gray-400 text-xs font-mono">{index + 1}</TableCell>
                          <TableCell className="text-gray-700 dark:text-gray-300 text-xs max-w-[200px]">
                            <div className="truncate" title={q.questionText}>{q.questionText}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{q.subject}</Badge>
                          </TableCell>
                          <TableCell className="text-gray-500 dark:text-gray-400 text-xs">{q.topic}</TableCell>
                          <TableCell className="text-center">
                            <span className="text-sm font-bold text-green-600 dark:text-green-400">{q.correctRate}%</span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`text-sm font-bold ${q.wrongRate > 50 ? 'text-red-600 dark:text-red-400' : q.wrongRate > 30 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500'}`}>
                              {q.wrongRate}%
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className={`text-xs font-medium border ${strength.bgColor} ${strength.color}`}>
                              {strength.label}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// ============================================
// Main Page
// ============================================
export default function GapAnalysisPage() {
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  const fetchData = useCallback(() => {
    setLoading(true);
    fetch('/api/analysis/gaps')
      .then(r => r.json())
      .then(d => {
        if (d.error) {
          toast.error(d.error);
          setData(null);
        } else {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => {
        toast.error('فشل في تحميل بيانات التحليل');
        setData(null);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = async (type: 'excel' | 'pdf') => {
    setExporting(true);
    try {
      if (type === 'excel') {
        const res = await fetch('/api/export/excel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'analysis' }),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'analysis.xlsx';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success('تم تصدير التحليل بنجاح');
        }
      } else {
        const res = await fetch('/api/export/analysis-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'تحليل_الفجوات.pdf';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success('تم تحميل ملف PDF بنجاح');
        } else {
          const err = await res.json();
          toast.error(err.error || 'فشل في التصدير');
        }
      }
    } catch {
      toast.error('فشل في التصدير');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Brain className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            تحليل الفجوات
          </h1>
          <p className="text-gray-500 mt-1">تحليل شامل لأداء الطلاب وتحديد نقاط الضعف</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('excel')}
            disabled={exporting}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-50 transition-colors"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            Excel
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            className="flex items-center gap-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-50 transition-colors"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            PDF
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : !data ? (
        <EmptyState message="لا توجد بيانات للتحليل" />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
                <TabsTrigger
                  value="general"
                  className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-900 px-4 py-2 text-sm font-medium"
                >
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4" />
                    تحليل عام
                  </div>
                </TabsTrigger>
                <TabsTrigger
                  value="comparison"
                  className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-900 px-4 py-2 text-sm font-medium"
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    مقارنة الفصول
                    {data.classComparison.length > 0 && (
                      <Badge variant="secondary" className="text-xs px-1.5 py-0">
                        {data.classComparison.length}
                      </Badge>
                    )}
                  </div>
                </TabsTrigger>
                <TabsTrigger
                  value="weaktopics"
                  className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-900 px-4 py-2 text-sm font-medium"
                >
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    المواضيع الضعيفة
                  </div>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="mt-6">
                <GeneralAnalysisTab data={data} results={data.results} />
              </TabsContent>

              <TabsContent value="comparison" className="mt-6">
                <ClassComparisonTab data={data} results={data.results} />
              </TabsContent>

              <TabsContent value="weaktopics" className="mt-6">
                <WeakTopicsTab />
              </TabsContent>
            </Tabs>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
