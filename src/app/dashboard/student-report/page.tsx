'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  BarChart3, TrendingUp, Award, Star, Search, Loader2,
  Brain, Target, CheckCircle, XCircle, MinusCircle,
  GraduationCap, BookOpen, Calendar, Hash, Sparkles,
  FileBarChart, Users, ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ──────────────────────────────────────────────────────
interface Student {
  id: string;
  name: string;
  studentId?: string | null;
  grade?: string | null;
  classRoom?: string | null;
  classSectionId?: string | null;
  classSection?: { name: string } | null;
}

interface StudentInfo {
  name: string;
  studentId: string;
  grade: string;
  classRoom: string | null;
  classSection: string | null;
}

interface Summary {
  totalExams: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  bestSubject: string;
  overallGrade: { label: string; color: string; bgColor: string; textColor: string };
}

interface ResultItem {
  id: string;
  studentName: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  correctAnswers?: number;
  wrongAnswers?: number;
  unanswered?: number;
  gradeLabel?: string;
  examTitle: string;
  subject: string;
  examType: string;
  grade: string;
  semester: string;
  createdAt: string;
}

interface SubjectItem {
  subject: string;
  average: number;
  examCount: number;
  highest: number;
  lowest: number;
  totalCorrect: number;
  totalWrong: number;
  totalUnanswered: number;
}

interface TrendItem {
  examTitle: string;
  subject: string;
  percentage: number;
  date: string;
}

interface ReportData {
  student: StudentInfo;
  summary: Summary;
  results: ResultItem[];
  subjectAnalysis: SubjectItem[];
  trendData: TrendItem[];
}

// ─── Helpers ────────────────────────────────────────────────────
const getGradeInfo = (p: number) => {
  if (p >= 90) return { label: 'ممتاز', color: '#22c55e', bg: 'bg-green-100', text: 'text-green-700' };
  if (p >= 80) return { label: 'جيد جداً', color: '#3b82f6', bg: 'bg-blue-100', text: 'text-blue-700' };
  if (p >= 70) return { label: 'جيد', color: '#f59e0b', bg: 'bg-amber-100', text: 'text-amber-700' };
  if (p >= 60) return { label: 'مقبول', color: '#f97316', bg: 'bg-orange-100', text: 'text-orange-700' };
  return { label: 'راسب', color: '#ef4444', bg: 'bg-red-100', text: 'text-red-700' };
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

const formatDate = (dateStr: string) => {
  try {
    return new Date(dateStr).toLocaleDateString('ar-YE', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

// ─── Component ──────────────────────────────────────────────────
export default function StudentReportPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStudentName, setSelectedStudentName] = useState('');
  const [report, setReport] = useState<ReportData | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState('');
  const [selectOpen, setSelectOpen] = useState(false);

  // Fetch students list
  useEffect(() => {
    fetch('/api/students')
      .then(r => r.json())
      .then(d => { setStudents(Array.isArray(d) ? d : []); setLoadingStudents(false); })
      .catch(() => { setStudents([]); setLoadingStudents(false); });
  }, []);

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.trim().toLowerCase();
    return students.filter(s =>
      s.name.toLowerCase().includes(q) || (s.studentId?.toLowerCase().includes(q))
    );
  }, [students, searchQuery]);

  // Find selected student object
  const selectedStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId);
  }, [students, selectedStudentId]);

  // Handle student selection
  const handleSelectStudent = (student: Student) => {
    setSelectedStudentId(student.id);
    setSelectedStudentName(student.name);
    setSearchQuery('');
    setSelectOpen(false);
    fetchReport(student);
  };

  // Handle typing in the search (deselect if empty)
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (!val.trim()) {
      setSelectedStudentId('');
      setSelectedStudentName('');
      setReport(null);
      setAiRecommendation('');
    }
  };

  // Fetch report data
  const fetchReport = async (student: Student) => {
    setLoadingReport(true);
    setReport(null);
    setAiRecommendation('');
    try {
      const params = new URLSearchParams();
      if (student.studentId) {
        params.set('studentId', student.studentId);
      } else {
        params.set('studentName', student.name);
      }
      const res = await fetch(`/api/student-report?${params}`);
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || 'فشل في تحميل التقرير');
        setLoadingReport(false);
        return;
      }
      const data = await res.json();
      if (data.results.length === 0) {
        toast.warning('لا توجد نتائج مسجلة لهذا الطالب');
      }
      setReport(data);
    } catch {
      toast.error('حدث خطأ أثناء تحميل التقرير');
    } finally {
      setLoadingReport(false);
    }
  };

  // AI Recommendations
  const handleAiAnalysis = async () => {
    if (!report) return;
    setAiLoading(true);
    setAiRecommendation('');
    try {
      const dataSummary = `
الطالب: ${report.student.name}
الصف: ${report.student.grade || 'غير محدد'}
الفصل: ${report.student.classRoom || 'غير محدد'} ${report.student.classSection ? '- ' + report.student.classSection : ''}
إجمالي الاختبارات: ${report.summary.totalExams}
المتوسط العام: ${report.summary.averageScore}%
أعلى درجة: ${report.summary.highestScore}%
أدنى درجة: ${report.summary.lowestScore}%
أفضل مادة: ${report.summary.bestSubject}
التقدير العام: ${report.summary.overallGrade.label}

تفاصيل النتائج:
${report.results.map(r => `- ${r.examTitle} (${r.subject}): ${r.percentage}% - ${getGradeInfo(r.percentage).label}`).join('\n')}

تحليل المواد:
${report.subjectAnalysis.map(s => `- ${s.subject}: متوسط ${s.average}%, ${s.examCount} اختبار`).join('\n')}`.trim();

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `حلل أداء هذا الطالب وقدّم توصيات عملية واضحة للتحسين:\n\n${dataSummary}`,
          conversationId: `student-report-${report.student.name}`,
        }),
      });

      if (!res.ok) throw new Error('AI request failed');
      const data = await res.json();
      setAiRecommendation(data.reply || 'لم يتم الحصول على توصيات');
    } catch {
      toast.error('حدث خطأ أثناء التحليل بالذكاء الاصطناعي');
    } finally {
      setAiLoading(false);
    }
  };

  // ─── SVG Bar Chart ─────────────────────────────────────────
  const PerformanceChart = ({ data }: { data: TrendItem[] }) => {
    if (data.length === 0) return null;
    const chartHeight = 200;
    const chartWidth = Math.max(500, data.length * 60);
    const maxPct = 100;
    const barWidth = Math.min(40, (chartWidth / data.length) * 0.6);
    const gap = (chartWidth - barWidth * data.length) / (data.length + 1);

    return (
      <div className="w-full overflow-x-auto" dir="ltr">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 50}`}
          className="w-full min-w-[500px]"
          style={{ maxHeight: 280 }}
        >
          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map(pct => {
            const y = chartHeight - (pct / maxPct) * chartHeight;
            return (
              <g key={pct}>
                <line x1={0} y1={y} x2={chartWidth} y2={y} stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4,4" />
                <text x={5} y={y - 5} fill="#9ca3af" fontSize="11" fontFamily="sans-serif">{pct}%</text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((item, i) => {
            const barHeight = Math.max(2, (item.percentage / maxPct) * chartHeight);
            const x = gap + i * (barWidth + gap);
            const y = chartHeight - barHeight;
            const color = getBarColor(item.percentage);

            return (
              <g key={i}>
                {/* Bar */}
                <rect x={x} y={y} width={barWidth} height={barHeight} rx={4} fill={color} opacity={0.85}>
                  <animate
                    attributeName="height"
                    from="0"
                    to={barHeight}
                    dur="0.6s"
                    fill="freeze"
                  />
                  <animate
                    attributeName="y"
                    from={chartHeight}
                    to={y}
                    dur="0.6s"
                    fill="freeze"
                  />
                </rect>
                {/* Percentage label */}
                <text
                  x={x + barWidth / 2}
                  y={y - 8}
                  textAnchor="middle"
                  fill={color}
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {item.percentage}%
                </text>
                {/* Subject label */}
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 18}
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize="10"
                  fontFamily="sans-serif"
                  transform={`rotate(-35, ${x + barWidth / 2}, ${chartHeight + 18})`}
                >
                  {item.subject.length > 10 ? item.subject.substring(0, 10) + '…' : item.subject}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  // ─── Render ──────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center">
            <FileBarChart className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">تقرير أداء الطالب</h1>
            <p className="text-gray-500 text-sm">تقرير شامل ومفصّل لأداء الطالب في جميع الاختبارات</p>
          </div>
        </div>
      </motion.div>

      {/* ─── Step 1: Student Selection ────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="border-0 bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              اختيار الطالب
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <Input
                    value={selectedStudentName || searchQuery}
                    onChange={e => handleSearchChange(e.target.value)}
                    onFocus={() => setSelectOpen(true)}
                    placeholder="ابحث باسم الطالب أو رقمه..."
                    className="pr-10 rounded-xl h-11"
                  />
                </div>
                {selectedStudentId && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedStudentId('');
                      setSelectedStudentName('');
                      setReport(null);
                      setAiRecommendation('');
                    }}
                    className="rounded-xl"
                  >
                    إلغاء
                  </Button>
                )}
              </div>

              {/* Dropdown */}
              <AnimatePresence>
                {selectOpen && (searchQuery.trim() || !selectedStudentId) && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 w-full z-50 bg-white rounded-xl border shadow-lg max-h-72 overflow-y-auto"
                  >
                    {loadingStudents ? (
                      <div className="p-6 flex items-center justify-center gap-2 text-gray-400">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm">جاري التحميل...</span>
                      </div>
                    ) : filteredStudents.length === 0 ? (
                      <div className="p-6 text-center text-gray-400 text-sm">
                        لا يوجد طلاب مطابقين
                      </div>
                    ) : (
                      filteredStudents.map(s => (
                        <button
                          key={s.id}
                          onClick={() => handleSelectStudent(s)}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 ${
                            selectedStudentId === s.id ? 'bg-teal-50' : ''
                          }`}
                        >
                          <div className="w-9 h-9 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <GraduationCap className="w-4 h-4 text-teal-700" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">{s.name}</p>
                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                              {s.studentId && (
                                <span className="flex items-center gap-1">
                                  <Hash className="w-3 h-3" />
                                  {s.studentId}
                                </span>
                              )}
                              {s.grade && (
                                <span className="flex items-center gap-1">
                                  <BookOpen className="w-3 h-3" />
                                  {s.grade}
                                </span>
                              )}
                              {s.classRoom && (
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5">
                                  {s.classRoom}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Click-away to close dropdown */}
            {selectOpen && (
              <div className="fixed inset-0 z-40" onClick={() => setSelectOpen(false)} />
            )}

            {/* Selected student info card */}
            {selectedStudent && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 p-4 bg-gradient-to-l from-teal-50 to-emerald-50 rounded-xl border border-teal-100"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-gray-900">{selectedStudent.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {selectedStudent.studentId && (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <Hash className="w-3 h-3" />
                          {selectedStudent.studentId}
                        </Badge>
                      )}
                      {selectedStudent.grade && (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <BookOpen className="w-3 h-3" />
                          {selectedStudent.grade}
                        </Badge>
                      )}
                      {selectedStudent.classRoom && (
                        <Badge variant="outline" className="text-xs">
                          {selectedStudent.classRoom}
                        </Badge>
                      )}
                      {selectedStudent.classSection && (
                        <Badge variant="outline" className="text-xs">
                          قسماً {selectedStudent.classSection}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Step 2: Loading ─────────────────────────────────── */}
      {loadingReport && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-80 bg-gray-100 rounded-xl animate-pulse" />
          <div className="h-60 bg-gray-100 rounded-xl animate-pulse" />
        </div>
      )}

      {/* ─── Report Content ────────────────────────────────────── */}
      {report && !loadingReport && (
        <AnimatePresence mode="wait">
          <motion.div
            key="report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            {/* ─── Summary Cards ───────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                <Card className="border-0 bg-indigo-50">
                  <CardContent className="p-4 text-center">
                    <BarChart3 className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
                    <div className="text-xl font-bold text-indigo-700">{report.summary.totalExams}</div>
                    <div className="text-xs text-indigo-500">اختبار</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <Card className="border-0 bg-teal-50">
                  <CardContent className="p-4 text-center">
                    <TrendingUp className="w-5 h-5 mx-auto text-teal-600 mb-1" />
                    <div className="text-xl font-bold text-teal-700">{report.summary.averageScore}%</div>
                    <div className="text-xs text-teal-500">المتوسط</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <Card className="border-0 bg-emerald-50">
                  <CardContent className="p-4 text-center">
                    <Award className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
                    <div className="text-xl font-bold text-emerald-700">{report.summary.highestScore}%</div>
                    <div className="text-xs text-emerald-500">أعلى درجة</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card className="border-0 bg-amber-50">
                  <CardContent className="p-4 text-center">
                    <Star className="w-5 h-5 mx-auto text-amber-600 mb-1" />
                    <div className="text-xl font-bold text-amber-700 truncate text-sm px-1">
                      {report.summary.bestSubject}
                    </div>
                    <div className="text-xs text-amber-500">أفضل مادة</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card className="border-0" style={{ backgroundColor: report.summary.overallGrade.color + '15' }}>
                  <CardContent className="p-4 text-center">
                    <Target className="w-5 h-5 mx-auto mb-1" style={{ color: report.summary.overallGrade.color }} />
                    <div className="text-xl font-bold" style={{ color: report.summary.overallGrade.color }}>
                      {report.summary.overallGrade.label}
                    </div>
                    <div className="text-xs text-gray-500">التقدير العام</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Card className="border-0 bg-red-50">
                  <CardContent className="p-4 text-center">
                    <TrendingUp className="w-5 h-5 mx-auto text-red-600 mb-1 rotate-180" />
                    <div className="text-xl font-bold text-red-700">{report.summary.lowestScore}%</div>
                    <div className="text-xs text-red-500">أدنى درجة</div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* ─── Performance Trend Chart ─────────────────────── */}
            {report.trendData.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card className="border-0 bg-white shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-teal-600" />
                      اتجاه الأداء عبر الاختبارات
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PerformanceChart data={report.trendData} />
                    <div className="flex items-center gap-4 mt-4 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> ممتاز (90%+)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> جيد جداً (80%+)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" /> جيد (70%+)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-orange-500 inline-block" /> مقبول (60%+)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> راسب (&lt;60%)
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ─── Detailed Results Table ──────────────────────── */}
            {report.results.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card className="border-0 bg-white shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-teal-600" />
                      تفاصيل النتائج
                      <Badge variant="secondary" className="text-xs">{report.results.length} نتيجة</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-10">#</TableHead>
                            <TableHead>الاختبار</TableHead>
                            <TableHead className="hidden lg:table-cell">المادة</TableHead>
                            <TableHead className="hidden md:table-cell">التاريخ</TableHead>
                            <TableHead className="text-center">الدرجة</TableHead>
                            <TableHead className="text-center">%</TableHead>
                            <TableHead className="hidden sm:table-cell text-center">التقدير</TableHead>
                            <TableHead className="hidden md:table-cell text-center">
                              <span className="flex items-center justify-center gap-1">
                                <CheckCircle className="w-3 h-3 text-green-500" />
                                ص
                              </span>
                            </TableHead>
                            <TableHead className="hidden md:table-cell text-center">
                              <span className="flex items-center justify-center gap-1">
                                <XCircle className="w-3 h-3 text-red-500" />
                                خ
                              </span>
                            </TableHead>
                            <TableHead className="hidden md:table-cell text-center">
                              <span className="flex items-center justify-center gap-1">
                                <MinusCircle className="w-3 h-3 text-gray-400" />
                                ب
                              </span>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {report.results.map((r, i) => {
                            const grade = getGradeInfo(r.percentage);
                            return (
                              <TableRow key={r.id} className="group">
                                <TableCell className="text-gray-400 text-sm">{i + 1}</TableCell>
                                <TableCell className="font-medium max-w-48 truncate" title={r.examTitle}>
                                  {r.examTitle || '-'}
                                </TableCell>
                                <TableCell className="hidden lg:table-cell text-gray-500 text-sm">
                                  {r.subject ? (
                                    <Badge variant="outline" className="text-xs font-normal">{r.subject}</Badge>
                                  ) : '-'}
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-gray-400 text-xs whitespace-nowrap">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {formatDate(r.createdAt)}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center font-medium">
                                  {r.totalScore}/{r.maxScore}
                                </TableCell>
                                <TableCell className={`text-center font-bold ${getPercentageColor(r.percentage)}`}>
                                  {r.percentage.toFixed(1)}%
                                </TableCell>
                                <TableCell className="hidden sm:table-cell text-center">
                                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${grade.bg} ${grade.text}`}>
                                    {grade.label}
                                  </span>
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-center text-green-600 font-medium">
                                  {r.correctAnswers ?? 0}
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-center text-red-600 font-medium">
                                  {r.wrongAnswers ?? 0}
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-center text-gray-400">
                                  {r.unanswered ?? 0}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ─── Subject-wise Analysis ───────────────────────── */}
            {report.subjectAnalysis.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Card className="border-0 bg-white shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-teal-600" />
                      تحليل المواد
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {report.subjectAnalysis.map((subject, i) => {
                        const grade = getGradeInfo(subject.average);
                        return (
                          <motion.div
                            key={subject.subject}
                            initial={{ opacity: 0, x: i % 2 === 0 ? 20 : -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3 + i * 0.05 }}
                            className="p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all"
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: grade.color }}
                                />
                                <span className="font-semibold text-gray-900 text-sm">{subject.subject}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-lg font-bold ${getPercentageColor(subject.average)}`}>
                                  {subject.average}%
                                </span>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${grade.bg} ${grade.text}`}>
                                  {grade.label}
                                </span>
                              </div>
                            </div>

                            {/* Progress bar */}
                            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mb-3">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${Math.min(100, subject.average)}%`,
                                  backgroundColor: grade.color,
                                }}
                              />
                            </div>

                            {/* Stats row */}
                            <div className="grid grid-cols-4 gap-2 text-center">
                              <div>
                                <div className="text-xs text-gray-400">اختبارات</div>
                                <div className="text-sm font-semibold text-gray-700">{subject.examCount}</div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-400">أعلى</div>
                                <div className="text-sm font-semibold text-green-600">{subject.highest}%</div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-400">أدنى</div>
                                <div className="text-sm font-semibold text-red-600">{subject.lowest}%</div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-400">ص/خ/ب</div>
                                <div className="text-xs font-medium text-gray-600">
                                  <span className="text-green-600">{subject.totalCorrect}</span>/
                                  <span className="text-red-600">{subject.totalWrong}</span>/
                                  <span className="text-gray-400">{subject.totalUnanswered}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ─── AI Recommendations ──────────────────────────── */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
              <Card className="border-0 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      تحليل الأداء بالذكاء الاصطناعي
                    </CardTitle>
                    <Button
                      onClick={handleAiAnalysis}
                      disabled={aiLoading || report.results.length === 0}
                      className="bg-gradient-to-l from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white rounded-xl gap-2 text-sm"
                    >
                      {aiLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          جاري التحليل...
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4" />
                          تحليل الأداء
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {aiLoading && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-violet-600">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm">جاري تحليل أداء الطالب...</span>
                      </div>
                      <div className="h-4 bg-gray-100 rounded animate-pulse w-full" />
                      <div className="h-4 bg-gray-100 rounded animate-pulse w-3/4" />
                      <div className="h-4 bg-gray-100 rounded animate-pulse w-5/6" />
                    </div>
                  )}

                  {aiRecommendation && !aiLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 bg-gradient-to-l from-violet-50 to-purple-50 rounded-xl border border-violet-100"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Brain className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 text-sm text-gray-700 leading-7 whitespace-pre-wrap">
                          {aiRecommendation}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {!aiRecommendation && !aiLoading && (
                    <div className="text-center py-8 text-gray-400">
                      <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">اضغط على &quot;تحليل الأداء&quot; للحصول على توصيات مخصصة من الذكاء الاصطناعي</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* ─── Empty State (no report yet) ─────────────────────── */}
      {!report && !loadingReport && !selectedStudentId && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 bg-white shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <GraduationCap className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 mb-2">اختر طالباً لعرض التقرير</h3>
              <p className="text-sm text-gray-400 max-w-md mx-auto">
                ابحث عن اسم الطالب أو رقمه في الحقل أعلاه وسيتم عرض تقرير شامل بأدائه في جميع الاختبارات
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
