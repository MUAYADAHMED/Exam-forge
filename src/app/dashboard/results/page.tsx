'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import {
  BarChart3, TrendingUp, Award, Star, ArrowLeft, Download, FileSpreadsheet,
  Search, Filter, Trash2, Printer, Trophy, CalendarDays, Users,
  ArrowUpCircle, ArrowDownCircle, MinusCircle,
} from 'lucide-react';
import { toast } from 'sonner';

// ─────────────── Custom Tooltip ───────────────

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right" dir="rtl">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}{entry.value !== undefined && entry.name.includes('%') ? '%' : ''}
        </p>
      ))}
    </div>
  );
}

// ─────────────── Types ───────────────

interface Result {
  id: string;
  studentName?: string;
  totalScore: number;
  maxScore: number;
  percentage?: number;
  correctAnswers?: number;
  wrongAnswers?: number;
  unanswered?: number;
  createdAt: string;
  examId?: string | null;
  examTitle?: string | null;
  subject?: string | null;
}

interface Exam {
  id: string;
  title: string;
}

export default function ResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const PAGE_SIZE_OPTIONS = [10, 20, 50];

  // ─── Page Numbers Helper ──────────────────────
  const generatePageNumbers = useCallback((current: number, total: number): (number | '...')[] => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | '...')[] = [];
    pages.push(1);
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }, []);

  useEffect(() => {
    fetch('/api/grading/results')
      .then(r => r.json())
      .then(d => { setResults(d || []); setLoading(false); })
      .catch(() => { setResults([]); setLoading(false); });

    fetch('/api/exams')
      .then(r => r.json())
      .then(d => { setExams(Array.isArray(d) ? d : []); })
      .catch(() => { setExams([]); });
  }, []);

  // ─── Delete result ───
  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/grading/results?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setResults(prev => prev.filter(r => r.id !== id));
        toast.success('تم حذف النتيجة بنجاح');
      } else {
        toast.error('فشل في حذف النتيجة');
      }
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    } finally {
      setDeleting(null);
    }
  }, []);

  // ─── Print results ───
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const filteredResults = useMemo(() => {
    return results.filter(r => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!r.studentName?.toLowerCase().includes(q)) return false;
      }
      if (gradeFilter !== 'all') {
        const p = r.percentage || 0;
        if (gradeFilter === 'excellent' && p < 90) return false;
        if (gradeFilter === 'very-good' && (p < 80 || p >= 90)) return false;
        if (gradeFilter === 'good' && (p < 70 || p >= 80)) return false;
        if (gradeFilter === 'acceptable' && (p < 60 || p >= 70)) return false;
        if (gradeFilter === 'poor' && p >= 60) return false;
      }
      if (examFilter !== 'all') {
        if (r.examId !== examFilter) return false;
      }
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        const resultDate = new Date(r.createdAt);
        if (resultDate < fromDate) return false;
      }
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        const resultDate = new Date(r.createdAt);
        if (resultDate > toDate) return false;
      }
      return true;
    });
  }, [results, search, gradeFilter, examFilter, dateFrom, dateTo]);

  // ─── Pagination ──────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredResults.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(currentPage * pageSize, filteredResults.length);
  const paginatedResults = filteredResults.slice(startIndex, endIndex);

  // Reset page when filters or page size change
  useEffect(() => setCurrentPage(1), [search, gradeFilter, examFilter, dateFrom, dateTo, pageSize]);

  const avg = results.length > 0
    ? Math.round(results.reduce((a, r) => a + (r.percentage || 0), 0) / results.length * 10) / 10
    : 0;

  const excellent = results.filter(r => (r.percentage || 0) >= 90).length;
  const veryGood = results.filter(r => (r.percentage || 0) >= 80 && (r.percentage || 0) < 90).length;
  const good = results.filter(r => (r.percentage || 0) >= 70 && (r.percentage || 0) < 80).length;
  const acceptable = results.filter(r => (r.percentage || 0) >= 60 && (r.percentage || 0) < 70).length;
  const poor = results.filter(r => (r.percentage || 0) < 60).length;

  // ─── Highest / Lowest scores ───
  const percentages = results.map(r => r.percentage || 0);
  const highest = percentages.length > 0 ? Math.max(...percentages) : 0;
  const lowest = percentages.length > 0 ? Math.min(...percentages) : 0;
  const passCount = percentages.filter(p => p >= 60).length;
  const failCount = percentages.length - passCount;

  // ─── Grade distribution percentages ───
  const gradeDistribution = useMemo(() => {
    const total = results.length;
    if (total === 0) return { excellent: 0, veryGood: 0, good: 0, acceptable: 0, poor: 0 };
    const exc = Math.round(excellent / total * 100);
    const vg = Math.round(veryGood / total * 100);
    const g = Math.round(good / total * 100);
    const acc = Math.round(acceptable / total * 100);
    const p = 100 - exc - vg - g - acc;
    return { excellent: exc, veryGood: vg, good: g, acceptable: acc, poor: Math.max(0, p) };
  }, [results, excellent, veryGood, good, acceptable, poor]);

  // ─── Performance Trend (grouped by date) ───
  const performanceTrend = useMemo(() => {
    const dateMap: Record<string, { total: number; count: number }> = {};
    results.forEach(r => {
      if (r.percentage != null) {
        const dateKey = new Date(r.createdAt).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
        if (!dateMap[dateKey]) dateMap[dateKey] = { total: 0, count: 0 };
        dateMap[dateKey].total += r.percentage;
        dateMap[dateKey].count++;
      }
    });
    return Object.entries(dateMap)
      .map(([date, data]) => ({
        date,
        avg: Math.round(data.total / data.count * 10) / 10,
        count: data.count,
      }))
      .slice(-14); // last 14 data points
  }, [results]);

  // ─── Subject Comparison ───
  const subjectComparison = useMemo(() => {
    const subjectMap: Record<string, { total: number; count: number }> = {};
    results.forEach(r => {
      const subject = r.subject || r.examTitle || 'غير محدد';
      if (r.percentage != null) {
        if (!subjectMap[subject]) subjectMap[subject] = { total: 0, count: 0 };
        subjectMap[subject].total += r.percentage;
        subjectMap[subject].count++;
      }
    });
    return Object.entries(subjectMap)
      .map(([subject, data]) => ({
        subject: subject.length > 18 ? subject.substring(0, 18) + '...' : subject,
        avg: Math.round(data.total / data.count * 10) / 10,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [results]);

  // ─── Pass/Fail Donut Data ───
  const passFailData = useMemo(() => [
    { name: 'ناجح', value: passCount, color: '#22c55e' },
    { name: 'راسب', value: failCount, color: '#ef4444' },
  ].filter(d => d.value > 0), [passCount, failCount]);

  // ─── Top 10 students ───
  const topStudents = useMemo(() => {
    const studentMap: Record<string, { name: string; total: number; count: number }> = {};
    results.forEach(r => {
      const name = r.studentName || 'بدون اسم';
      if (!studentMap[name]) studentMap[name] = { name, total: 0, count: 0 };
      studentMap[name].total += r.percentage || 0;
      studentMap[name].count += 1;
    });
    return Object.values(studentMap)
      .map(s => ({ ...s, avg: Math.round(s.total / s.count * 10) / 10 }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 10);
  }, [results]);

  // ─── Average per exam ───
  const examAverages = useMemo(() => {
    const examMap: Record<string, { title: string; total: number; count: number }> = {};
    results.forEach(r => {
      const key = r.examId || r.examTitle || 'unknown';
      const title = r.examTitle || 'اختبار بدون اسم';
      if (!examMap[key]) examMap[key] = { title, total: 0, count: 0 };
      examMap[key].total += r.percentage || 0;
      examMap[key].count += 1;
    });
    return Object.values(examMap)
      .map(e => ({ ...e, avg: Math.round(e.total / e.count * 10) / 10 }))
      .sort((a, b) => b.avg - a.avg);
  }, [results]);

  const getGrade = (p: number) => {
    if (p >= 90) return { label: 'ممتاز', color: 'bg-green-100 text-green-700' };
    if (p >= 80) return { label: 'جيد جداً', color: 'bg-blue-100 text-blue-700' };
    if (p >= 70) return { label: 'جيد', color: 'bg-amber-100 text-amber-700' };
    if (p >= 60) return { label: 'مقبول', color: 'bg-orange-100 text-orange-700' };
    return { label: 'ضعيف', color: 'bg-red-100 text-red-700' };
  };

  const getPercentageColor = (p: number) => {
    if (p >= 90) return 'text-green-600';
    if (p >= 80) return 'text-blue-600';
    if (p >= 70) return 'text-amber-600';
    if (p >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getBarColor = (p: number) => {
    if (p >= 90) return '#22c55e';
    if (p >= 80) return '#3b82f6';
    if (p >= 70) return '#f59e0b';
    if (p >= 60) return '#f97316';
    return '#ef4444';
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/export/excel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'results' }) });
      if (res.ok) { const blob = await res.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'results.xlsx'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); toast.success('تم تصدير النتائج بنجاح'); }
    } catch { toast.error('فشل في التصدير'); } finally { setExporting(false); }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/export/results-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: examFilter !== 'all' ? examFilter : undefined }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'نتائج_الاختبار.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('تم تحميل ملف PDF بنجاح');
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في التصدير');
      }
    } catch {
      toast.error('فشل في التصدير');
    } finally {
      setExporting(false);
    }
  };

  const isFiltering = search.trim() || gradeFilter !== 'all' || examFilter !== 'all' || dateFrom || dateTo;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">النتائج</h1>
          <p className="text-gray-500 mt-1">عرض وتحليل نتائج الطلاب</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handlePrint} disabled={filteredResults.length === 0} variant="outline" className="rounded-xl gap-2">
            <Printer className="w-4 h-4" /> طباعة
          </Button>
          <Button onClick={handleExportExcel} disabled={exporting || results.length === 0} className="bg-green-600 hover:bg-green-700 rounded-xl gap-2">
            <FileSpreadsheet className="w-4 h-4" /> تصدير Excel
          </Button>
          <Button onClick={handleExportPDF} disabled={exporting || results.length === 0} variant="outline" className="rounded-xl gap-2">
            <Download className="w-4 h-4" /> تصدير PDF
          </Button>
        </div>
      </div>

      {/* ═══ Summary Cards (7 cards) ═══ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card className="border-0 bg-indigo-50 dark:bg-indigo-950">
            <CardContent className="p-4 text-center">
              <TrendingUp className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
              <div className="text-xl font-bold text-indigo-700 dark:text-indigo-300">{avg}%</div>
              <div className="text-xs text-indigo-500">المتوسط</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="border-0 bg-green-50 dark:bg-green-950">
            <CardContent className="p-4 text-center">
              <Award className="w-5 h-5 mx-auto text-green-600 mb-1" />
              <div className="text-xl font-bold text-green-700 dark:text-green-300">{excellent}</div>
              <div className="text-xs text-green-500">ممتاز</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 bg-blue-50 dark:bg-blue-950">
            <CardContent className="p-4 text-center">
              <Star className="w-5 h-5 mx-auto text-blue-600 mb-1" />
              <div className="text-xl font-bold text-blue-700 dark:text-blue-300">{veryGood}</div>
              <div className="text-xs text-blue-500">جيد جداً</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="border-0 bg-amber-50 dark:bg-amber-950">
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-5 h-5 mx-auto text-amber-600 mb-1" />
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300">{good}</div>
              <div className="text-xs text-amber-500">جيد</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 bg-orange-50 dark:bg-orange-950">
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-5 h-5 mx-auto text-orange-600 mb-1" />
              <div className="text-xl font-bold text-orange-700 dark:text-orange-300">{acceptable}</div>
              <div className="text-xs text-orange-500">مقبول</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="border-0 bg-red-50 dark:bg-red-950">
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-5 h-5 mx-auto text-red-600 mb-1" />
              <div className="text-xl font-bold text-red-700 dark:text-red-300">{poor}</div>
              <div className="text-xs text-red-500">ضعيف</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="border-0 bg-violet-50 dark:bg-violet-950">
            <CardContent className="p-4 text-center">
              <ArrowUpCircle className="w-5 h-5 mx-auto text-green-600 mb-1" />
              <div className="text-xl font-bold text-green-700 dark:text-green-300">{highest}%</div>
              <div className="text-xs text-gray-500">الأعلى</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══ Grade Distribution Bar (full width) ═══ */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
        <Card className="border-0 bg-white dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-500" />
              توزيع الدرجات
            </CardTitle>
          </CardHeader>
          <CardContent>
            {results.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-gray-400">
                <BarChart3 className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs">سيظهر التوزيع عند وجود نتائج</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-8 rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                  {gradeDistribution.excellent > 0 && (
                    <div className="h-full transition-all duration-700 ease-out flex items-center justify-center" style={{ width: `${gradeDistribution.excellent}%`, backgroundColor: '#22c55e' }}>
                      {gradeDistribution.excellent >= 8 && <span className="text-[10px] font-bold text-white drop-shadow">{gradeDistribution.excellent}%</span>}
                    </div>
                  )}
                  {gradeDistribution.veryGood > 0 && (
                    <div className="h-full transition-all duration-700 ease-out flex items-center justify-center" style={{ width: `${gradeDistribution.veryGood}%`, backgroundColor: '#3b82f6' }}>
                      {gradeDistribution.veryGood >= 8 && <span className="text-[10px] font-bold text-white drop-shadow">{gradeDistribution.veryGood}%</span>}
                    </div>
                  )}
                  {gradeDistribution.good > 0 && (
                    <div className="h-full transition-all duration-700 ease-out flex items-center justify-center" style={{ width: `${gradeDistribution.good}%`, backgroundColor: '#f59e0b' }}>
                      {gradeDistribution.good >= 8 && <span className="text-[10px] font-bold text-white drop-shadow">{gradeDistribution.good}%</span>}
                    </div>
                  )}
                  {gradeDistribution.acceptable > 0 && (
                    <div className="h-full transition-all duration-700 ease-out flex items-center justify-center" style={{ width: `${gradeDistribution.acceptable}%`, backgroundColor: '#f97316' }}>
                      {gradeDistribution.acceptable >= 8 && <span className="text-[10px] font-bold text-white drop-shadow">{gradeDistribution.acceptable}%</span>}
                    </div>
                  )}
                  {gradeDistribution.poor > 0 && (
                    <div className="h-full transition-all duration-700 ease-out flex items-center justify-center" style={{ width: `${gradeDistribution.poor}%`, backgroundColor: '#ef4444' }}>
                      {gradeDistribution.poor >= 8 && <span className="text-[10px] font-bold text-white drop-shadow">{gradeDistribution.poor}%</span>}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-2">
                  {[
                    { label: 'ممتاز', pct: gradeDistribution.excellent, color: '#22c55e' },
                    { label: 'جيد جداً', pct: gradeDistribution.veryGood, color: '#3b82f6' },
                    { label: 'جيد', pct: gradeDistribution.good, color: '#f59e0b' },
                    { label: 'مقبول', pct: gradeDistribution.acceptable, color: '#f97316' },
                    { label: 'ضعيف', pct: gradeDistribution.poor, color: '#ef4444' },
                  ].map((g) => (
                    <div key={g.label} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: g.color }} />
                      <span className="text-xs text-gray-500 flex-1">{g.label}</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{g.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══ Charts Row: Trend Line (1/2) | Pass/Fail Donut (1/2) ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Trend Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="border-0 bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                اتجاه الأداء عبر الوقت
              </CardTitle>
            </CardHeader>
            <CardContent>
              {performanceTrend.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <TrendingUp className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات كافية</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={performanceTrend} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="avg" name="المتوسط %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3, fill: '#4f46e5' }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Pass/Fail Donut */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card className="border-0 bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Award className="w-4 h-4 text-green-500" />
                نسبة النجاح والرسوب
              </CardTitle>
            </CardHeader>
            <CardContent>
              {passFailData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <Award className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات بعد</p>
                </div>
              ) : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="50%" height={200}>
                    <PieChart>
                      <Pie data={passFailData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                        {passFailData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-4 flex-1">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">
                        {results.length > 0 ? Math.round(passCount / results.length * 100) : 0}%
                      </div>
                      <div className="text-xs text-gray-500 mt-1">نسبة النجاح</div>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-center flex-1">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-green-500" />
                          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{passCount}</span>
                        </div>
                        <p className="text-[11px] text-gray-400">ناجح</p>
                      </div>
                      <div className="text-center flex-1">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-red-500" />
                          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{failCount}</span>
                        </div>
                        <p className="text-[11px] text-gray-400">راسب</p>
                      </div>
                    </div>
                    {percentages.length > 0 && (
                      <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-400">أعلى درجة</span>
                          <span className="font-bold text-green-600">{highest}%</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-400">أدنى درجة</span>
                          <span className="font-bold text-red-600">{lowest}%</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══ Top 10 Students & Exam Averages ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Students Ranking */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="border-0 bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                أفضل 10 طلاب
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topStudents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-gray-400">
                  <Users className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات بعد</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {topStudents.map((student, index) => {
                    const grade = getGrade(student.avg);
                    const rankColors = [
                      'bg-amber-100 text-amber-700 border-amber-300',
                      'bg-gray-100 text-gray-600 border-gray-300',
                      'bg-orange-100 text-orange-700 border-orange-300',
                    ];
                    const rankClass = index < 3 ? rankColors[index] : 'bg-indigo-50 text-indigo-600 border-indigo-200';
                    return (
                      <motion.div
                        key={student.name}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + index * 0.04 }}
                        className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2"
                      >
                        <span className={`text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center border shrink-0 ${rankClass}`}>
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex-1 truncate">{student.name}</span>
                        <span className={`text-sm font-bold ${getPercentageColor(student.avg)}`}>
                          {student.avg}%
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${grade.color}`}>
                          {grade.label}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Exam Averages Comparison */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
          <Card className="border-0 bg-white dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-500" />
                متوسط الدرجات حسب الاختبار
              </CardTitle>
            </CardHeader>
            <CardContent>
              {examAverages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-gray-400">
                  <BarChart3 className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات بعد</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {examAverages.map((exam, index) => (
                    <motion.div
                      key={exam.title}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.55 + index * 0.05 }}
                      className="space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-[60%]">{exam.title}</span>
                        <span className={`text-sm font-bold ${getPercentageColor(exam.avg)}`}>
                          {exam.avg}% ({exam.count} نتيجة)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${exam.avg}%` }}
                          transition={{ duration: 0.8, delay: 0.6 + index * 0.05 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: getBarColor(exam.avg) }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══ Results Table ═══ */}
      <Card className="border-0 bg-white dark:bg-gray-900 overflow-hidden print:shadow-none print:border print:border-gray-300">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-lg">
              جدول النتائج
              {isFiltering && (
                <Badge variant="secondary" className="mr-2 text-xs">
                  {filteredResults.length} نتيجة
                </Badge>
              )}
            </CardTitle>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="ابحث باسم الطالب..."
                  className="pr-10 rounded-xl w-full sm:w-56 h-9"
                />
              </div>
              <Select value={gradeFilter} onValueChange={setGradeFilter}>
                <SelectTrigger className="rounded-xl w-full sm:w-40 h-9">
                  <Filter className="w-4 h-4 ml-1 text-gray-400" />
                  <SelectValue placeholder="التقدير" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع التقديرات</SelectItem>
                  <SelectItem value="excellent">ممتاز (90-100%)</SelectItem>
                  <SelectItem value="very-good">جيد جداً (80-89%)</SelectItem>
                  <SelectItem value="good">جيد (70-79%)</SelectItem>
                  <SelectItem value="acceptable">مقبول (60-69%)</SelectItem>
                  <SelectItem value="poor">ضعيف (0-59%)</SelectItem>
                </SelectContent>
              </Select>
              <Select value={examFilter} onValueChange={setExamFilter}>
                <SelectTrigger className="rounded-xl w-full sm:w-48 h-9">
                  <SelectValue placeholder="الاختبار" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الاختبارات</SelectItem>
                  {exams.map(exam => (
                    <SelectItem key={exam.id} value={exam.id}>
                      {exam.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date range filter */}
          <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <CalendarDays className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-sm text-gray-500">الفترة:</span>
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">من</label>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="rounded-lg w-36 h-8 text-sm" />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">إلى</label>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="rounded-lg w-36 h-8 text-sm" />
            </div>
            {(dateFrom || dateTo) && (
              <Button variant="ghost" size="sm" onClick={() => { setDateFrom(''); setDateTo(''); }} className="text-xs text-gray-400 hover:text-gray-600 h-8">
                مسح التاريخ
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 animate-pulse space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-12 bg-gray-100 dark:bg-gray-800 rounded" />)}
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">
                {isFiltering ? 'لا توجد نتائج تطابق البحث' : 'لا توجد نتائج بعد'}
              </p>
              <p className="text-sm mt-1">
                {isFiltering ? 'حاول تغيير معايير البحث أو التصفية' : 'سجل نتائج الطلاب من صفحة التصحيح'}
              </p>
              {isFiltering && (
                <Button variant="outline" onClick={() => { setSearch(''); setGradeFilter('all'); setExamFilter('all'); setDateFrom(''); setDateTo(''); }} className="mt-4 rounded-xl">
                  مسح الفلاتر
                </Button>
              )}
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>الطالب</TableHead>
                    <TableHead className="hidden lg:table-cell">المادة</TableHead>
                    <TableHead className="hidden xl:table-cell">الاختبار</TableHead>
                    <TableHead className="text-center">الدرجة</TableHead>
                    <TableHead className="text-center">%</TableHead>
                    <TableHead className="hidden sm:table-cell">التقدير</TableHead>
                    <TableHead className="hidden md:table-cell text-center">صحيحة</TableHead>
                    <TableHead className="hidden md:table-cell text-center">خاطئة</TableHead>
                    <TableHead className="hidden md:table-cell text-center">بدون إجابة</TableHead>
                    <TableHead className="hidden lg:table-cell">التاريخ</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedResults.map((r, i) => {
                    const grade = getGrade(r.percentage || 0);
                    return (
                      <TableRow key={r.id} className="group print:group-hover:bg-white">
                        <TableCell className="text-gray-400 text-sm">{startIndex + i + 1}</TableCell>
                        <TableCell className="font-medium">{r.studentName || 'بدون اسم'}</TableCell>
                        <TableCell className="hidden lg:table-cell text-gray-500 text-sm">{r.subject || '-'}</TableCell>
                        <TableCell className="hidden xl:table-cell text-gray-500 text-sm max-w-32 truncate">
                          {r.examTitle || '-'}
                        </TableCell>
                        <TableCell className="text-center font-medium">{r.totalScore}/{r.maxScore}</TableCell>
                        <TableCell className={`text-center font-bold ${getPercentageColor(r.percentage || 0)}`}>
                          {r.percentage ? r.percentage.toFixed(1) : 0}%
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${grade.color}`}>{grade.label}</span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-center text-green-600">{r.correctAnswers || 0}</TableCell>
                        <TableCell className="hidden md:table-cell text-center text-red-600">{r.wrongAnswers || 0}</TableCell>
                        <TableCell className="hidden md:table-cell text-center text-gray-400">{r.unanswered || 0}</TableCell>
                        <TableCell className="hidden lg:table-cell text-gray-400 text-xs print:table-cell">
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ar-SA') : '-'}
                        </TableCell>
                        <TableCell className="print:hidden">
                          <div className="flex items-center gap-1">
                            <Link href={`/dashboard/results/${r.id}`}>
                              <Button variant="ghost" size="sm" className="text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                <ArrowLeft className="w-4 h-4" />
                              </Button>
                            </Link>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={deleting === r.id}
                                  className="text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600 hover:bg-red-50"
                                >
                                  {deleting === r.id ? (
                                    <span className="w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
                                  ) : (
                                    <Trash2 className="w-4 h-4" />
                                  )}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent dir="rtl">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>حذف النتيجة؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    سيتم حذف نتيجة الطالب &quot;{r.studentName || 'بدون اسم'}&quot; نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(r.id)} className="bg-red-600 hover:bg-red-700">حذف</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-gray-50/50 dark:bg-gray-800/50">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  عرض {startIndex + 1} - {endIndex} من {filteredResults.length} نتيجة
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="rounded-lg">
                      السابق
                    </Button>
                    {generatePageNumbers(currentPage, totalPages).map((item, idx) =>
                      item === '...' ? (
                        <span key={`ellipsis-${idx}`} className="w-8 h-8 flex items-center justify-center text-gray-400">...</span>
                      ) : (
                        <Button key={item} variant={currentPage === item ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(item as number)} className="w-8 h-8 p-0 rounded-lg">
                          {item}
                        </Button>
                      )
                    )}
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="rounded-lg">
                      التالي
                    </Button>
                  </div>
                  <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                    <SelectTrigger className="h-8 w-[5.5rem] text-xs rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAGE_SIZE_OPTIONS.map(opt => (
                        <SelectItem key={opt} value={String(opt)}>{opt} / صفحة</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
