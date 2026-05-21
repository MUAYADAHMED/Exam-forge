'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  GraduationCap, BarChart3, Trophy, Target, TrendingUp,
  Printer, Users, Calendar, ChevronRight, ChevronLeft, Eye,
  BookOpen, ClipboardList, Filter, X,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, ReferenceLine,
} from 'recharts';

// ─── Types ───
interface Student {
  id: string;
  name: string;
  studentId?: string | null;
  grade?: string | null;
  classRoom?: string | null;
  classSectionId?: string | null;
  classSection?: {
    id: string;
    name: string;
    grade: string;
    sectionType?: string | null;
  } | null;
}

interface Result {
  id: string;
  studentId?: string | null;
  studentName?: string;
  totalScore: number;
  maxScore: number;
  percentage?: number | null;
  gradeLabel?: string | null;
  createdAt: string;
  examId?: string | null;
  examTitle?: string | null;
  subject?: string | null;
}

// ─── Constants ───
const PAGE_SIZE = 8;

// ─── Helpers ───
function getGrade(pct: number) {
  if (pct >= 90) return { label: 'ممتاز', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', hex: '#22c55e' };
  if (pct >= 75) return { label: 'جيد جداً', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', hex: '#3b82f6' };
  if (pct >= 60) return { label: 'جيد', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', hex: '#f59e0b' };
  return { label: 'ضعيف', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', hex: '#ef4444' };
}

function getScoreColor(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 75) return '#6366f1';
  if (pct >= 60) return '#f59e0b';
  return '#ef4444';
}

function getBarColor(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 75) return '#6366f1';
  if (pct >= 60) return '#f59e0b';
  return '#ef4444';
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right" dir="rtl">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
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

// ─── Main Component ───
export default function StudentPortalPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [allResults, setAllResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    Promise.all([
      fetch('/api/students').then(r => r.json()),
      fetch('/api/grading/results').then(r => r.json()),
    ]).then(([studentsRes, resultsRes]) => {
      setStudents(Array.isArray(studentsRes) ? studentsRes : []);
      setAllResults(Array.isArray(resultsRes) ? resultsRes : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const selectedStudent = useMemo(
    () => students.find(s => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const [subjectFilter, setSubjectFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });

  const studentResults = useMemo(() => {
    if (!selectedStudent) return [];
    let results = allResults.filter(r =>
      r.studentId === selectedStudent.id
    );
    // Fallback to name matching if studentId is not set on results
    if (results.length === 0) {
      results = allResults.filter(r =>
        r.studentName?.trim() === selectedStudent.name.trim()
      );
    }
    // Filter by subject
    if (subjectFilter && subjectFilter !== '__all__') {
      results = results.filter(r => r.subject === subjectFilter);
    }
    // Filter by date range
    if (dateRange.start) {
      results = results.filter(r => new Date(r.createdAt) >= new Date(dateRange.start));
    }
    if (dateRange.end) {
      results = results.filter(r => new Date(r.createdAt) <= new Date(dateRange.end + 'T23:59:59'));
    }
    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [allResults, selectedStudent, subjectFilter, dateRange]);

  // Handle student selection change (resets page and filters)
  const handleStudentChange = useCallback((value: string) => {
    setSelectedStudentId(value);
    setCurrentPage(1);
    setSubjectFilter('');
    setDateRange({ start: '', end: '' });
  }, []);

  // Get unique subjects from results for filter dropdown
  const availableSubjects = useMemo(() => {
    const subjects = new Set<string>();
    allResults.forEach(r => {
      if (r.subject) subjects.add(r.subject);
    });
    return Array.from(subjects).sort();
  }, [allResults]);

  // ─── Performance Stats ───
  const stats = useMemo(() => {
    if (studentResults.length === 0) {
      return { totalExams: 0, avgScore: 0, highestScore: 0, passRate: 0 };
    }
    const pcts = studentResults.map(r => r.percentage || 0);
    const avgScore = pcts.reduce((a, b) => a + b, 0) / pcts.length;
    const highestScore = Math.max(...pcts);
    const passRate = (pcts.filter(p => p >= 60).length / pcts.length) * 100;
    return {
      totalExams: studentResults.length,
      avgScore: Math.round(avgScore * 10) / 10,
      highestScore: Math.round(highestScore * 10) / 10,
      passRate: Math.round(passRate * 10) / 10,
    };
  }, [studentResults]);

  // ─── Pagination ───
  const totalPages = Math.ceil(studentResults.length / PAGE_SIZE);
  const paginatedResults = useMemo(() => {
    return studentResults.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  }, [studentResults, currentPage]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [currentPage, totalPages]);

  // ─── Chart Data ───
  const chartData = useMemo(() => {
    return [...studentResults]
      .reverse()
      .filter(r => r.percentage != null)
      .map((r, i) => ({
        name: r.examTitle
          ? (r.examTitle.length > 14 ? r.examTitle.substring(0, 14) + '...' : r.examTitle)
          : `اختبار ${i + 1}`,
        fullTitle: r.examTitle || `اختبار ${i + 1}`,
        الدرجة: r.percentage as number,
        date: new Date(r.createdAt).toLocaleDateString('ar-SA'),
        fill: getBarColor(r.percentage as number),
      }));
  }, [studentResults]);

  // ─── Print Handler ───
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // ─── Loading State ───
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ─── Print Styles ─── */}
      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { background: white !important; }
          .print-card {
            border: 1px solid #e5e7eb !important;
            box-shadow: none !important;
            break-inside: avoid;
            margin-bottom: 12px;
          }
          .print-header {
            text-align: center;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 2px solid #1e1b4b;
          }
          .print-header h1 {
            font-size: 22px;
            color: #1e1b4b;
            margin: 0 0 4px 0;
          }
          .print-header p {
            font-size: 13px;
            color: #6b7280;
            margin: 0;
          }
          .print-stats {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 16px;
          }
          .print-stat {
            text-align: center;
            padding: 10px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
          }
          .print-stat-value {
            font-size: 20px;
            font-weight: 700;
            color: #312e81;
          }
          .print-stat-label {
            font-size: 11px;
            color: #6b7280;
            margin-top: 2px;
          }
          .print-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            direction: rtl;
          }
          .print-table th {
            background: #f3f4f6;
            padding: 8px;
            border: 1px solid #d1d5db;
            font-weight: 600;
            text-align: right;
          }
          .print-table td {
            padding: 6px 8px;
            border: 1px solid #e5e7eb;
            text-align: right;
          }
          .print-footer {
            text-align: center;
            margin-top: 20px;
            padding-top: 12px;
            border-top: 1px solid #d1d5db;
            font-size: 11px;
            color: #9ca3af;
          }
          .print-student-info {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 16px;
            padding: 12px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background: #f9fafb;
          }
          .print-student-info-item {
            text-align: center;
          }
          .print-student-info-item .label {
            font-size: 10px;
            color: #9ca3af;
          }
          .print-student-info-item .value {
            font-size: 14px;
            font-weight: 600;
            color: #1f2937;
          }
        }
      `}</style>

      <div className="space-y-6">
        {/* ─── Header Banner ─── */}
        <motion.div {...fadeInUp}>
          <Card className="overflow-hidden border-0 bg-gradient-to-l from-indigo-600 via-indigo-500 to-violet-500 text-white shadow-lg rounded-xl no-print">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shrink-0">
                    <GraduationCap className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold">بوابة الطالب</h1>
                    <p className="text-white/80 mt-1 text-sm sm:text-base">
                      عرض النتائج والأداء الفردي للطالب
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[100px]">
                    <div className="text-xl font-bold">{students.length}</div>
                    <div className="text-white/70 text-xs">طالب مسجل</div>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[100px]">
                    <div className="text-xl font-bold">{allResults.length}</div>
                    <div className="text-white/70 text-xs">نتيجة</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ─── Student Selection ─── */}
        <motion.div {...fadeInUp} transition={{ delay: 0.05 }} className="no-print">
          <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 rounded-xl">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="flex-1 sm:w-80">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                      اختر الطالب
                    </label>
                    <Select value={selectedStudentId} onValueChange={handleStudentChange}>
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue placeholder="ابحث واختر طالباً..." />
                      </SelectTrigger>
                      <SelectContent>
                        {students.length === 0 ? (
                          <SelectItem value="__none" disabled>لا يوجد طلاب</SelectItem>
                        ) : (
                          students.map(s => (
                            <SelectItem key={s.id} value={s.id}>
                              <span className="flex items-center gap-2">
                                <span className="font-medium">{s.name}</span>
                                {s.classSection && (
                                  <span className="text-xs text-gray-400">
                                    ({s.classSection.grade} - {s.classSection.name})
                                  </span>
                                )}
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {selectedStudent && (
                  <div className="text-xs text-gray-400 sm:mt-5">
                    تم العثور على {studentResults.length} نتيجة
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ─── Filters (visible when student is selected) ─── */}
        {selectedStudent && (
          <motion.div {...fadeInUp} transition={{ delay: 0.07 }} className="no-print">
            <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 rounded-xl">
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Filter className="w-4 h-4" />
                    <span>تصفية:</span>
                  </div>
                  <div className="flex-1 min-w-[140px] max-w-[200px]">
                    <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                      <SelectTrigger className="h-9 rounded-lg text-sm">
                        <SelectValue placeholder="المادة" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">كل المواد</SelectItem>
                        {availableSubjects.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={dateRange.start}
                      onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                      className="h-9 rounded-lg text-sm w-[140px]"
                      placeholder="من تاريخ"
                    />
                    <span className="text-gray-400 text-sm">-</span>
                    <Input
                      type="date"
                      value={dateRange.end}
                      onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                      className="h-9 rounded-lg text-sm w-[140px]"
                      placeholder="إلى تاريخ"
                    />
                  </div>
                  {(subjectFilter || dateRange.start || dateRange.end) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 rounded-lg text-gray-500"
                      onClick={() => {
                        setSubjectFilter('');
                        setDateRange({ start: '', end: '' });
                      }}
                    >
                      <X className="w-4 h-4 ml-1" />
                      مسح التصفية
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ─── Print-Only Header (visible only when printing) ─── */}
        {selectedStudent && (
          <div className="print-only">
            <div className="print-header">
              <h1>مسبك الامتحانات - Exam Forge</h1>
              <p>تقرير أداء الطالب</p>
            </div>
            <div className="print-student-info">
              <div className="print-student-info-item">
                <div className="label">الاسم</div>
                <div className="value">{selectedStudent.name}</div>
              </div>
              <div className="print-student-info-item">
                <div className="label">الصف</div>
                <div className="value">{selectedStudent.classSection?.grade || selectedStudent.grade || '-'}</div>
              </div>
              <div className="print-student-info-item">
                <div className="label">الشعبة</div>
                <div className="value">{selectedStudent.classSection?.name || selectedStudent.classRoom || '-'}</div>
              </div>
              <div className="print-student-info-item">
                <div className="label">رقم الهوية</div>
                <div className="value">{selectedStudent.studentId || '-'}</div>
              </div>
            </div>
            <div className="print-stats">
              <div className="print-stat">
                <div className="print-stat-value">{stats.totalExams}</div>
                <div className="print-stat-label">إجمالي الاختبارات</div>
              </div>
              <div className="print-stat">
                <div className="print-stat-value">{stats.avgScore}%</div>
                <div className="print-stat-label">متوسط الدرجات</div>
              </div>
              <div className="print-stat">
                <div className="print-stat-value">{stats.highestScore}%</div>
                <div className="print-stat-label">أعلى درجة</div>
              </div>
              <div className="print-stat">
                <div className="print-stat-value">{stats.passRate}%</div>
                <div className="print-stat-label">نسبة النجاح</div>
              </div>
            </div>
            <table className="print-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>الاختبار</th>
                  <th>المادة</th>
                  <th>الدرجة</th>
                  <th>النسبة</th>
                  <th>التقدير</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {studentResults.map((r, i) => {
                  const pct = r.percentage || 0;
                  const grade = getGrade(pct);
                  return (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td>{r.examTitle || '-'}</td>
                      <td>{r.subject || '-'}</td>
                      <td>{r.totalScore}/{r.maxScore}</td>
                      <td>{pct.toFixed(1)}%</td>
                      <td>{r.gradeLabel || grade.label}</td>
                      <td>{new Date(r.createdAt).toLocaleDateString('ar-SA')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="print-footer">
              تقرير صادر من نظام مسبك الامتحانات - {new Date().toLocaleDateString('ar-SA')}
            </div>
          </div>
        )}

        {/* ─── Student Content ─── */}
        <AnimatePresence mode="wait">
          {selectedStudent ? (
            <motion.div
              key={selectedStudent.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 no-print"
            >
              {/* ─── Student Overview Card ─── */}
              <motion.div {...fadeInUp} transition={{ delay: 0.08 }}>
                <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 rounded-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shrink-0">
                        {selectedStudent.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 truncate">
                          {selectedStudent.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                          {selectedStudent.classSection && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{selectedStudent.classSection.grade}</span>
                            </div>
                          )}
                          {(selectedStudent.classSection?.name || selectedStudent.classRoom) && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                              <ClipboardList className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{selectedStudent.classSection?.name || selectedStudent.classRoom}</span>
                            </div>
                          )}
                          {selectedStudent.studentId && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                              <Users className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{selectedStudent.studentId}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="hidden sm:flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl border-indigo-200 text-indigo-600 dark:border-indigo-800 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                          onClick={handlePrint}
                        >
                          <Printer className="w-4 h-4 ml-2" />
                          طباعة التقرير
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* ─── Performance Summary Cards ─── */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <motion.div {...fadeInUp} transition={{ delay: 0.1 }}>
                  <Card className="border-0 shadow-sm bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/30 dark:to-violet-950/30 rounded-xl h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-xl flex items-center justify-center">
                          <ClipboardList className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-indigo-700 dark:text-indigo-300">{stats.totalExams}</div>
                      <div className="text-xs text-indigo-500 dark:text-indigo-400 mt-1">إجمالي الاختبارات</div>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div {...fadeInUp} transition={{ delay: 0.13 }}>
                  <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-xl h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/50 rounded-xl flex items-center justify-center">
                          <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-blue-700 dark:text-blue-300">{stats.avgScore}%</div>
                      <div className="text-xs text-blue-500 dark:text-blue-400 mt-1">متوسط الدرجات</div>
                      <Progress value={stats.avgScore} className="mt-2 h-1.5 [&>div]:bg-blue-500" />
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div {...fadeInUp} transition={{ delay: 0.16 }}>
                  <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30 rounded-xl h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl flex items-center justify-center">
                          <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-emerald-700 dark:text-emerald-300">{stats.highestScore}%</div>
                      <div className="text-xs text-emerald-500 dark:text-emerald-400 mt-1">أعلى درجة</div>
                      <Progress value={stats.highestScore} className="mt-2 h-1.5 [&>div]:bg-emerald-500" />
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div {...fadeInUp} transition={{ delay: 0.19 }}>
                  <Card className="border-0 shadow-sm bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30 rounded-xl h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-violet-100 dark:bg-violet-900/50 rounded-xl flex items-center justify-center">
                          <Target className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                        </div>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-violet-700 dark:text-violet-300">{stats.passRate}%</div>
                      <div className="text-xs text-violet-500 dark:text-violet-400 mt-1">نسبة النجاح</div>
                      <Progress value={stats.passRate} className="mt-2 h-1.5 [&>div]:bg-violet-500" />
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              <Separator className="opacity-50" />

              {/* ─── Results Table ─── */}
              <motion.div {...fadeInUp} transition={{ delay: 0.22 }}>
                <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      نتائج الاختبارات
                      <Badge variant="outline" className="text-xs mr-auto bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800">
                        {studentResults.length} نتيجة
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {studentResults.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                        <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                          <Users className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                        </div>
                        <p className="text-lg font-medium text-gray-500 dark:text-gray-400">لا توجد نتائج لهذا الطالب</p>
                        <p className="text-sm mt-1 text-gray-400">لم يتم تسجيل أي نتائج بعد</p>
                      </div>
                    ) : (
                      <>
                        <div className="max-h-[420px] overflow-y-auto rounded-lg border dark:border-gray-800">
                          <Table>
                            <TableHeader className="sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
                              <TableRow>
                                <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400 w-10">#</TableHead>
                                <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400">الاختبار</TableHead>
                                <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400 hidden md:table-cell">المادة</TableHead>
                                <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">الدرجة</TableHead>
                                <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">النسبة</TableHead>
                                <TableHead className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400">التقدير</TableHead>
                                <TableHead className="text-right text-xs font-semibold text-gray-600 dark:text-gray-400 hidden sm:table-cell">التاريخ</TableHead>
                                <TableHead className="w-12"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {paginatedResults.map((r, i) => {
                                const pct = r.percentage || 0;
                                const grade = getGrade(pct);
                                const rowNum = (currentPage - 1) * PAGE_SIZE + i + 1;
                                return (
                                  <TableRow key={r.id} className="group hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors">
                                    <TableCell className="text-gray-400 text-xs font-mono">{rowNum}</TableCell>
                                    <TableCell className="font-medium text-sm text-gray-800 dark:text-gray-200 max-w-40 truncate" title={r.examTitle || undefined}>
                                      {r.examTitle || '-'}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-gray-500 text-xs max-w-32 truncate" title={r.subject || undefined}>
                                      {r.subject || '-'}
                                    </TableCell>
                                    <TableCell className="text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                                      {r.totalScore}/{r.maxScore}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <span className="font-bold text-sm" style={{ color: getScoreColor(pct) }}>
                                        {pct.toFixed(1)}%
                                      </span>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <Badge className={`text-xs px-2 py-0.5 rounded-full font-medium border-0 ${grade.color}`}>
                                        {r.gradeLabel || grade.label}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell text-gray-500 text-xs">
                                      <div className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {new Date(r.createdAt).toLocaleDateString('ar-SA')}
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <a href={`/dashboard/results/${r.id}`}>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </Button>
                                      </a>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        {/* ─── Pagination ─── */}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between mt-4 pt-3 border-t dark:border-gray-800">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              عرض {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, studentResults.length)} من {studentResults.length} نتيجة
                            </span>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-lg"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                              >
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                              {pageNumbers.map(page => (
                                <Button
                                  key={page}
                                  variant={page === currentPage ? 'default' : 'outline'}
                                  size="sm"
                                  className={`h-8 w-8 p-0 rounded-lg text-xs ${page === currentPage ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : ''}`}
                                  onClick={() => setCurrentPage(page)}
                                >
                                  {page}
                                </Button>
                              ))}
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-lg"
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* ─── Performance Chart ─── */}
              <motion.div {...fadeInUp} transition={{ delay: 0.28 }}>
                <Card className="border-0 shadow-sm bg-white dark:bg-gray-900 rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      أداء الطالب في الاختبارات
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {chartData.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                        <BarChart3 className="w-12 h-12 mb-3 opacity-30" />
                        <p className="text-sm">لا توجد بيانات كافية لعرض الرسم البياني</p>
                      </div>
                    ) : (
                      <div className="h-72 sm:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />
                            <XAxis
                              dataKey="name"
                              tick={{ fontSize: 11, fill: '#6b7280' }}
                              axisLine={{ stroke: '#e5e7eb' }}
                              tickLine={false}
                            />
                            <YAxis
                              domain={[0, 100]}
                              tick={{ fontSize: 11, fill: '#6b7280' }}
                              axisLine={{ stroke: '#e5e7eb' }}
                              tickLine={false}
                            />
                            <Tooltip
                              content={<CustomTooltip />}
                              formatter={(v: number, name: string) => [`${v.toFixed(1)}%`, name]}
                              labelFormatter={(label: string, payload: any) =>
                                payload?.[0]?.payload?.fullTitle || label
                              }
                            />
                            <ReferenceLine y={60} stroke="#f59e0b" strokeDasharray="5 5" strokeOpacity={0.6} />
                            <Bar dataKey="الدرجة" name="الدرجة" radius={[6, 6, 0, 0]} barSize={28}>
                              {chartData.map((entry, i) => (
                                <Cell key={i} fill={entry.fill} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                    {chartData.length > 0 && (
                      <div className="flex items-center justify-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-green-500" />
                          <span>ممتاز (90%+)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-indigo-500" />
                          <span>جيد جداً (75%+)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-yellow-500" />
                          <span>جيد (60%+)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-sm bg-red-500" />
                          <span>ضعيف</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* ─── Print Report Button (Mobile) ─── */}
              <motion.div {...fadeInUp} transition={{ delay: 0.32 }} className="sm:hidden">
                <Button
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white h-12 text-base"
                  onClick={handlePrint}
                >
                  <Printer className="w-5 h-5 ml-2" />
                  طباعة تقرير الطالب
                </Button>
              </motion.div>

              {/* ─── Print Report Button (Desktop) ─── */}
              <motion.div {...fadeInUp} transition={{ delay: 0.32 }} className="hidden sm:flex justify-end">
                <Button
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-8 h-11"
                  onClick={handlePrint}
                >
                  <Printer className="w-4 h-4 ml-2" />
                  طباعة تقرير الطالب
                </Button>
              </motion.div>
            </motion.div>
          ) : (
            /* ─── Empty State ─── */
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 text-gray-400"
            >
              <div className="w-24 h-24 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/20 rounded-full flex items-center justify-center mb-5">
                <GraduationCap className="w-12 h-12 text-indigo-300 dark:text-indigo-700" />
              </div>
              <p className="text-lg font-medium text-gray-500 dark:text-gray-400">اختر طالباً لعرض التقرير</p>
              <p className="text-sm mt-1 text-gray-400">استخدم القائمة المنسدلة أعلاه لاختيار طالب وعرض نتائجه</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
