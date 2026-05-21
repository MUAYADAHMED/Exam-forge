'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  BarChart3, TrendingUp, TrendingDown, Brain, FileQuestion,
  Download, Loader2, AlertCircle, CheckCircle, XCircle,
  PieChart as PieChartIcon,
  Scale, Target,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid,
  TooltipProps,
} from 'recharts';
import { toast } from 'sonner';

// ─── Types ───
interface QuestionStat {
  id: string;
  questionText: string;
  type: string;
  topic: string;
  difficulty: string;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  totalCount: number;
  examTitle: string;
  correctAnswer: string;
  correctRate?: number;
  wrongRate?: number;
  unansweredRate?: number;
}

interface StatsData {
  summary: {
    totalQuestions: number;
    avgCorrectRate: number;
    easyAvg: number;
    mediumAvg: number;
    hardAvg: number;
    totalResults: number;
    subjects?: string[];
  };
  mostCorrect: QuestionStat[];
  mostWrong: QuestionStat[];
  allStats: QuestionStat[];
}

// ─── Constants ───
const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#22c55e',
  medium: '#f59e0b',
  hard: '#ef4444',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
};

const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

// ─── Helpers ───
function getDifficultyBadge(d: string) {
  if (d === 'easy') return { label: 'سهل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
  if (d === 'medium') return { label: 'متوسط', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' };
  if (d === 'hard') return { label: 'صعب', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
  return { label: '-', color: 'bg-gray-100 text-gray-500' };
}

function getRateColor(rate: number) {
  if (rate >= 80) return 'text-green-600 dark:text-green-400';
  if (rate >= 60) return 'text-blue-600 dark:text-blue-400';
  if (rate >= 40) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
}

function formatTooltipValue(value: number): string {
  // Whole numbers (like 3, 5, 10) are counts — show as "X سؤال"
  if (Number.isInteger(value)) {
    return `${value} سؤال`;
  }
  // Decimals are percentages — show as "X%"
  return `${value.toFixed(1)}%`;
}

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right">
      {label && <p className="text-xs text-gray-500 mb-1">{label}</p>}
      {payload.map((entry, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? formatTooltipValue(entry.value) : entry.value}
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

// ─── Main Component ───
export default function QuestionStatsPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetch('/api/questions/statistics')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/export/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'questions-stats' }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'question-stats.xlsx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('تم تصدير إحصائيات الأسئلة بنجاح');
      }
    } catch {
      toast.error('فشل في التصدير');
    } finally {
      setExporting(false);
    }
  };

  // ─── Difficulty Distribution Data ───
  const difficultyDistribution = (() => {
    if (!data?.allStats) return [];
    const counts: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
    data.allStats.forEach(q => {
      if (q.difficulty && counts[q.difficulty] !== undefined) {
        counts[q.difficulty]++;
      }
    });
    return [
      { name: 'سهل', value: counts.easy, color: DIFFICULTY_COLORS.easy },
      { name: 'متوسط', value: counts.medium, color: DIFFICULTY_COLORS.medium },
      { name: 'صعب', value: counts.hard, color: DIFFICULTY_COLORS.hard },
    ].filter(d => d.value > 0);
  })();

  // ─── Difficulty Correct Rate Data ───
  const difficultyRateData = (() => {
    if (!data) return [];
    const arr = [];
    if (data.summary.easyAvg > 0) arr.push({ name: 'سهل', متوسط_الصواب: data.summary.easyAvg, fill: DIFFICULTY_COLORS.easy });
    if (data.summary.mediumAvg > 0) arr.push({ name: 'متوسط', متوسط_الصواب: data.summary.mediumAvg, fill: DIFFICULTY_COLORS.medium });
    if (data.summary.hardAvg > 0) arr.push({ name: 'صعب', متوسط_الصواب: data.summary.hardAvg, fill: DIFFICULTY_COLORS.hard });
    return arr;
  })();

  // ─── Difficulty Balance Assessment ───
  const difficultyBalance = (() => {
    if (!data?.allStats || data.allStats.length === 0) return null;
    const total = data.allStats.length;
    const counts: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
    data.allStats.forEach(q => {
      if (q.difficulty && counts[q.difficulty] !== undefined) {
        counts[q.difficulty]++;
      }
    });
    const easyPct = total > 0 ? Math.round((counts.easy / total) * 100) : 0;
    const mediumPct = total > 0 ? Math.round((counts.medium / total) * 100) : 0;
    const hardPct = total > 0 ? Math.round((counts.hard / total) * 100) : 0;
    const idealMin = 20;
    const idealMax = 40;

    const easyOk = easyPct >= idealMin && easyPct <= idealMax + 10;
    const mediumOk = mediumPct >= idealMin && mediumPct <= idealMax + 10;
    const hardOk = hardPct >= idealMin - 5 && hardPct <= idealMax;

    const isBalanced = easyOk && mediumOk && hardOk && (mediumPct >= easyPct - 10 && mediumPct >= hardPct - 5);

    return {
      easyPct, mediumPct, hardPct,
      easyOk, mediumOk, hardOk,
      isBalanced,
      total,
    };
  })();

  // ─── Loading State ───
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
        <div className="h-60 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!data || data.summary.totalQuestions === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg">لا توجد بيانات كافية لعرض الإحصائيات</p>
        <p className="text-sm mt-1">يجب تسجيل نتائج الطلاب أولاً من صفحة التصحيح</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">إحصائيات الأسئلة</h1>
          <p className="text-gray-500 mt-1">تحليل أداء كل سؤال لتحسين بنك الأسئلة</p>
        </div>
        <Button
          onClick={handleExportExcel}
          disabled={exporting}
          className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-xl gap-2"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          تصدير Excel
        </Button>
      </div>

      {/* ─── Summary Cards ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { icon: BarChart3, label: 'إجمالي الأسئلة', value: data.summary.totalQuestions, color: 'from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30', iconColor: 'text-violet-600 dark:text-violet-400', valueColor: 'text-violet-700 dark:text-violet-300', subColor: 'text-violet-500 dark:text-violet-400' },
          { icon: TrendingUp, label: 'متوسط الصواب', value: `${data.summary.avgCorrectRate}%`, color: 'from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30', iconColor: 'text-blue-600 dark:text-blue-400', valueColor: 'text-blue-700 dark:text-blue-300', subColor: 'text-blue-500 dark:text-blue-400' },
          { icon: CheckCircle, label: 'سهل - نسبة الصواب', value: `${data.summary.easyAvg}%`, color: 'from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30', iconColor: 'text-green-600 dark:text-green-400', valueColor: 'text-green-700 dark:text-green-300', subColor: 'text-green-500 dark:text-green-400' },
          { icon: Target, label: 'متوسط - نسبة الصواب', value: `${data.summary.mediumAvg}%`, color: 'from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30', iconColor: 'text-yellow-600 dark:text-yellow-400', valueColor: 'text-yellow-700 dark:text-yellow-300', subColor: 'text-yellow-500 dark:text-yellow-400' },
          { icon: XCircle, label: 'صعب - نسبة الصواب', value: `${data.summary.hardAvg}%`, color: 'from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30', iconColor: 'text-red-500 dark:text-red-400', valueColor: 'text-red-600 dark:text-red-300', subColor: 'text-red-500 dark:text-red-400' },
        ].map((card, i) => (
          <motion.div key={i} {...fadeInUp} transition={{ delay: i * 0.05 }}>
            <Card className={`border-0 shadow-sm bg-gradient-to-br ${card.color}`}>
              <CardContent className="p-4 text-center">
                <card.icon className={`w-5 h-5 mx-auto ${card.iconColor} mb-1`} />
                <div className={`text-xl font-bold ${card.valueColor}`}>{card.value}</div>
                <div className={`text-xs ${card.subColor}`}>{card.label}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ─── Charts Row: Difficulty Pie + Difficulty Correct Rate ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Difficulty Distribution Pie */}
        <motion.div {...fadeInUp} transition={{ delay: 0.15 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                توزيع مستويات الصعوبة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {difficultyDistribution.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <PieChartIcon className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">لا توجد بيانات</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={difficultyDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {difficultyDistribution.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Average Correct Rate by Difficulty */}
        <motion.div {...fadeInUp} transition={{ delay: 0.2 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                نسبة الصواب حسب الصعوبة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {difficultyRateData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <BarChart3 className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">لا توجد بيانات</p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={difficultyRateData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="متوسط_الصواب" name="متوسط الصواب" radius={[6, 6, 0, 0]} barSize={50}>
                        {difficultyRateData.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Difficulty Balance Indicator ─── */}
      {difficultyBalance && (
        <motion.div {...fadeInUp} transition={{ delay: 0.25 }}>
          <Card className={`border-0 shadow-sm ${
            difficultyBalance.isBalanced
              ? 'bg-gradient-to-l from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800'
              : 'bg-gradient-to-l from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border border-amber-200 dark:border-amber-800'
          }`}>
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  difficultyBalance.isBalanced ? 'bg-green-100 dark:bg-green-900/30' : 'bg-amber-100 dark:bg-amber-900/30'
                }`}>
                  <Scale className={`w-5 h-5 ${difficultyBalance.isBalanced ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`} />
                </div>
                <div className="flex-1">
                  <h3 className={`font-bold mb-2 ${difficultyBalance.isBalanced ? 'text-green-800 dark:text-green-300' : 'text-amber-800 dark:text-amber-300'}`}>
                    توازن مستويات الصعوبة
                    <Badge className={`mr-2 text-xs ${difficultyBalance.isBalanced ? 'bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200' : 'bg-amber-200 text-amber-800 dark:bg-amber-800 dark:text-amber-200'}`}>
                      {difficultyBalance.isBalanced ? 'متوازن' : 'يحتاج تعديل'}
                    </Badge>
                  </h3>
                  <div className="grid grid-cols-3 gap-4 mt-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600 dark:text-gray-400">سهل</span>
                        <span className={`font-bold ${difficultyBalance.easyOk ? 'text-green-600' : 'text-red-500'}`}>
                          {difficultyBalance.easyPct}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                        <div
                          className="h-2.5 rounded-full transition-all duration-700"
                          style={{
                            width: `${difficultyBalance.easyPct}%`,
                            backgroundColor: difficultyBalance.easyOk ? '#22c55e' : '#ef4444',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600 dark:text-gray-400">متوسط</span>
                        <span className={`font-bold ${difficultyBalance.mediumOk ? 'text-green-600' : 'text-red-500'}`}>
                          {difficultyBalance.mediumPct}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                        <div
                          className="h-2.5 rounded-full transition-all duration-700"
                          style={{
                            width: `${difficultyBalance.mediumPct}%`,
                            backgroundColor: difficultyBalance.mediumOk ? '#22c55e' : '#ef4444',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600 dark:text-gray-400">صعب</span>
                        <span className={`font-bold ${difficultyBalance.hardOk ? 'text-green-600' : 'text-red-500'}`}>
                          {difficultyBalance.hardPct}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                        <div
                          className="h-2.5 rounded-full transition-all duration-700"
                          style={{
                            width: `${difficultyBalance.hardPct}%`,
                            backgroundColor: difficultyBalance.hardOk ? '#22c55e' : '#ef4444',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  {!difficultyBalance.isBalanced && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-3">
                      ⚠ النسب المثالية: سهل 20-30%، متوسط 30-50%، صعب 15-30%
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Most Correct Questions ─── */}
      {data.mostCorrect.length > 0 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.3 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-7 h-7 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
                </div>
                الأسئلة الأكثر إجابة صحيحة
                <Badge variant="outline" className="text-xs mr-auto">أعلى {data.mostCorrect.length} أسئلة</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>السؤال</TableHead>
                      <TableHead className="text-center">نسبة الصواب</TableHead>
                      <TableHead className="hidden sm:table-cell text-center">صحيحة</TableHead>
                      <TableHead className="hidden sm:table-cell text-center">خاطئة</TableHead>
                      <TableHead className="hidden md:table-cell">الصعوبة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.mostCorrect.map((q, i) => {
                      const rate = q.totalCount > 0 ? (q.correctCount / q.totalCount) * 100 : 0;
                      const diff = getDifficultyBadge(q.difficulty);
                      return (
                        <TableRow key={q.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50">
                          <TableCell className="text-gray-400 text-sm">{i + 1}</TableCell>
                          <TableCell className="max-w-[300px]">
                            <p className="text-sm font-medium truncate text-gray-800 dark:text-gray-200">{q.questionText}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{q.examTitle}</p>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-16 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div className="h-full bg-green-500 rounded-full" style={{ width: `${rate}%` }} />
                              </div>
                              <span className={`font-bold text-sm ${getRateColor(rate)}`}>{rate.toFixed(0)}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-center text-green-600 dark:text-green-400">{q.correctCount}</TableCell>
                          <TableCell className="hidden sm:table-cell text-center text-red-600 dark:text-red-400">{q.wrongCount}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${diff.color}`}>{diff.label}</span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Most Wrong Questions ─── */}
      {data.mostWrong.length > 0 && (
        <motion.div {...fadeInUp} transition={{ delay: 0.35 }}>
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-7 h-7 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                  <TrendingDown className="w-4 h-4 text-red-600 dark:text-red-400" />
                </div>
                الأسئلة الأكثر تحدياً
                <Badge variant="outline" className="text-xs mr-auto">أعلى {data.mostWrong.length} أسئلة</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>السؤال</TableHead>
                      <TableHead className="text-center">نسبة الخطأ</TableHead>
                      <TableHead className="hidden sm:table-cell text-center">خاطئة</TableHead>
                      <TableHead className="hidden sm:table-cell text-center">صحيحة</TableHead>
                      <TableHead className="hidden md:table-cell">الصعوبة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.mostWrong.map((q, i) => {
                      const rate = q.totalCount > 0 ? (q.wrongCount / q.totalCount) * 100 : 0;
                      const diff = getDifficultyBadge(q.difficulty);
                      return (
                        <TableRow key={q.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50">
                          <TableCell className="text-gray-400 text-sm">{i + 1}</TableCell>
                          <TableCell className="max-w-[300px]">
                            <p className="text-sm font-medium truncate text-gray-800 dark:text-gray-200">{q.questionText}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{q.examTitle}</p>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-16 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div className="h-full bg-red-500 rounded-full" style={{ width: `${rate}%` }} />
                              </div>
                              <span className={`font-bold text-sm ${rate >= 50 ? 'text-red-600 dark:text-red-400' : 'text-yellow-600 dark:text-yellow-400'}`}>{rate.toFixed(0)}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-center text-red-600 dark:text-red-400">{q.wrongCount}</TableCell>
                          <TableCell className="hidden sm:table-cell text-center text-green-600 dark:text-green-400">{q.correctCount}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${diff.color}`}>{diff.label}</span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Recommendation ─── */}
      <motion.div {...fadeInUp} transition={{ delay: 0.4 }}>
        <Card className="border-0 bg-gradient-to-l from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-800">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Brain className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-blue-800 dark:text-blue-300 mb-2">توصيات لتحسين بنك الأسئلة</h3>
                <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
                  {data.summary.hardAvg < 40 && <li>• أسئلة الصعوبة العالية صعبة جداً ({data.summary.hardAvg}% نسبة صواب) — يُنصح بتبسيطها</li>}
                  {data.summary.easyAvg > 90 && <li>• أسئلة المستوى السهل سهلة جداً ({data.summary.easyAvg}% نسبة صواب) — يُنصح بتطويرها</li>}
                  {difficultyBalance && !difficultyBalance.isBalanced && (
                    <li>• توزيع الصعوبة غير متوازن — يُفضل أن تكون النسب: سهل 20-30%، متوسط 30-50%، صعب 15-30%</li>
                  )}
                  <li>• مراجعة الأسئلة الأكثر خطأ وتوضيح المفاهيم المرتبطة بها</li>
                  <li>• تنويع مستويات الصعوبة في كل اختبار لقياس مستويات مختلفة</li>
                  <li>• مراجعة الخيارات في أسئلة الاختيار المتعدد لتقليل الغموض</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
