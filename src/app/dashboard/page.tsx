'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import AdvancedCharts from '@/components/advanced-charts';
import {
  BookOpen,
  FileText,
  Users,
  BarChart3,
  TrendingUp,
  ArrowLeft,
  GraduationCap,
  ClipboardCheck,
  FileBarChart2,
  Search,
  UserCog,
  AlertTriangle,
  CalendarDays,
  Target,
  Brain,
  Sparkles,
  ChevronLeft,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  AlertCircle,
  Trophy,
  CircleDot,
  Bell,
  BookPlus,
  CheckCheck,
  UserPlus,
  Upload,
  ScrollText,
  FileSpreadsheet,
  Megaphone,
  Calendar,
  UserCheck,
  ArrowUpRight,
  Hash,
} from 'lucide-react';

// ─────────────── Chart Constants ───────────────

const CHART_COLORS = ['#4f46e5', '#3b82f6', '#f59e0b', '#22c55e', '#8b5cf6', '#ef4444', '#ec4899'];

const GRADE_PIE_COLORS: Record<string, string> = {
  'ممتاز': '#22c55e',
  'جيد جداً': '#3b82f6',
  'جيد': '#f59e0b',
  'مقبول': '#f97316',
  'راسب': '#ef4444',
};

// ─────────────── Custom Tooltip (RTL-aware) ───────────────

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right" dir="rtl" style={{ minWidth: '160px' }}>
      <p className="text-xs text-gray-500 mb-1 font-medium">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {entry.value}%
        </p>
      ))}
    </div>
  );
}

function CustomBarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 text-right" dir="rtl" style={{ minWidth: '160px' }}>
      <p className="text-xs text-gray-500 mb-1 font-medium">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {entry.value}%
        </p>
      ))}
    </div>
  );
}

// ─────────────── RTL Legend ───────────────

function RTLLegend({ payload }: any) {
  if (!payload?.length) return null;
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2" dir="rtl">
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="text-[11px] text-gray-500">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─────────────── Types ───────────────

interface BankData {
  id: string;
  name: string;
  subject: string;
  grade?: string | null;
  _count: { questions: number; exams: number };
}

interface ExamData {
  id: string;
  title: string;
  status: string;
  grade?: string | null;
  semester?: string | null;
  examType?: string | null;
  createdAt: string;
  _count: { models: number };
  bank: { name: string; subject: string; grade?: string | null } | null;
}

interface StudentData {
  id: string;
  name: string;
  grade?: string | null;
}

interface TeacherData {
  id: string;
  name: string;
}

interface AnnouncementData {
  id: string;
  title: string;
  content: string;
  type: string;
  grade?: string | null;
  isActive?: boolean;
  createdAt: string;
}

interface CalendarEventData {
  id: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
  type: string;
  grade?: string | null;
}

interface ResultData {
  id: string;
  studentName?: string | null;
  totalScore: number;
  maxScore: number;
  percentage: number | null;
  gradeLabel?: string | null;
  createdAt: string;
  examId?: string | null;
  examTitle?: string | null;
  model?: {
    exam: {
      id: string;
      title: string;
      bank?: { subject: string } | null;
    } | null;
  } | null;
  sheet?: {
    examId: string;
  } | null;
}

interface SchoolSettings {
  schoolName?: string;
  academicYear?: string;
  [key: string]: string | undefined;
}

interface WeakSubject {
  subject: string;
  avgScore: number;
  examCount: number;
}

interface TimelineEvent {
  id: string;
  type: 'exam_created' | 'result_recorded' | 'bank_created' | 'student_added';
  title: string;
  description: string;
  time: string;
  timestamp: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
}

interface TopStudent {
  name: string;
  avgPercentage: number;
  examCount: number;
  bestScore: number;
}

// ─────────────── Helpers ───────────────

function getGradeLabel(pct: number): string {
  if (pct >= 90) return 'ممتاز';
  if (pct >= 80) return 'جيد جداً';
  if (pct >= 70) return 'جيد';
  if (pct >= 60) return 'مقبول';
  return 'راسب';
}

function getGradeColor(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 80) return '#3b82f6';
  if (pct >= 70) return '#f59e0b';
  if (pct >= 60) return '#f97316';
  return '#ef4444';
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'active':
      return <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 hover:bg-indigo-100">نشط</Badge>;
    case 'draft':
      return <Badge className="bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100">مسودة</Badge>;
    case 'closed':
      return <Badge className="bg-red-50 text-red-600 border-red-200 hover:bg-red-50">مغلق</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getAnnouncementTypeBadge(type: string) {
  switch (type) {
    case 'urgent':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">عاجل</Badge>;
    case 'exam':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">اختبار</Badge>;
    case 'event':
      return <Badge className="bg-violet-100 text-violet-700 border-violet-200 hover:bg-violet-100">فعالية</Badge>;
    case 'general':
      return <Badge className="bg-sky-100 text-sky-700 border-sky-200 hover:bg-sky-100">عام</Badge>;
    default:
      return <Badge className="bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100">إعلان</Badge>;
  }
}

function getEventTypeBadge(type: string) {
  switch (type) {
    case 'exam':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">اختبار</Badge>;
    case 'holiday':
      return <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">إجازة</Badge>;
    case 'event':
      return <Badge className="bg-violet-100 text-violet-700 border-violet-200 hover:bg-violet-100">فعالية</Badge>;
    case 'meeting':
      return <Badge className="bg-sky-100 text-sky-700 border-sky-200 hover:bg-sky-100">اجتماع</Badge>;
    default:
      return <Badge className="bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100">أخرى</Badge>;
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-YE', {
    month: 'short',
    day: 'numeric',
  });
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  if (diffDays < 30) return `منذ ${Math.floor(diffDays / 7)} أسبوع`;
  return formatDate(dateStr);
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

function daysUntilText(dateStr: string): string {
  const days = daysUntil(dateStr);
  if (days < 0) return `منذ ${Math.abs(days)} يوم`;
  if (days === 0) return 'اليوم';
  if (days === 1) return 'غداً';
  if (days <= 7) return `بعد ${days} أيام`;
  return `بعد ${Math.ceil(days / 7)} أسبوع`;
}

// ─────────────── Animation Variants ───────────────

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const timelineItemVariants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

// ─────────────── Main Component ───────────────

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [banks, setBanks] = useState<BankData[]>([]);
  const [exams, setExams] = useState<ExamData[]>([]);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [results, setResults] = useState<ResultData[]>([]);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>({});
  const [now, setNow] = useState(new Date());
  const [teachers, setTeachers] = useState<TeacherData[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementData[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventData[]>([]);
  const [attendanceStats, setAttendanceStats] = useState({ presentPercent: 92, total: 0 });

  // ─── Live Clock ───
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      fetch('/api/question-banks').then(r => r.json()),
      fetch('/api/exams').then(r => r.json()),
      fetch('/api/students').then(r => r.json()),
      fetch('/api/grading/results').then(r => r.json()),
      fetch('/api/settings/school').then(r => r.json()).catch(() => ({})),
      fetch('/api/teachers').then(r => r.json()).catch(() => []),
      fetch('/api/announcements?active=true').then(r => r.json()).catch(() => []),
      fetch('/api/calendar').then(r => r.json()).catch(() => []),
      fetch('/api/attendance?stats=true').then(r => r.json()).catch(() => ({ presentPercent: 0, total: 0 })),
    ]).then(([banksRes, examsRes, studentsRes, resultsRes, settingsRes, teachersRes, announcementsRes, calendarRes, attendanceRes]) => {
      setBanks(Array.isArray(banksRes) ? banksRes : []);
      setExams(Array.isArray(examsRes) ? examsRes : []);
      setStudents(Array.isArray(studentsRes) ? studentsRes : []);
      setResults(Array.isArray(resultsRes) ? resultsRes : []);
      setSchoolSettings(typeof settingsRes === 'object' && !Array.isArray(settingsRes) ? settingsRes : {});
      setTeachers(Array.isArray(teachersRes) ? teachersRes : []);
      setAnnouncements(Array.isArray(announcementsRes) ? announcementsRes : []);
      setCalendarEvents(Array.isArray(calendarRes) ? calendarRes : []);
      if (typeof attendanceRes === 'object' && !Array.isArray(attendanceRes)) {
        setAttendanceStats({
          presentPercent: attendanceRes.presentPercent || 92,
          total: attendanceRes.total || 0,
        });
      }
      setLoading(false);
    });
  }, []);

  // ─── Time/Date Strings ───
  const timeStr = now.toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('ar-YE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const hijriDateStr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);

  // ─── Computed Stats ───
  const stats = useMemo(() => {
    const totalQuestions = banks.reduce((sum, b) => sum + (b._count?.questions || 0), 0);
    const activeExams = exams.filter(e => e.status === 'active').length;
    const totalStudents = students.length;
    const studentsWithResults = new Set(
      results.filter(r => r.studentName).map(r => r.studentName)
    ).size;

    const percentages = results.filter(r => r.percentage != null).map(r => r.percentage as number);
    const avgPerformance = percentages.length > 0
      ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length * 10) / 10
      : 0;
    const passRate = percentages.length > 0
      ? Math.round(percentages.filter(p => p >= 60).length / percentages.length * 100)
      : 0;

    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const examsThisMonth = exams.filter(e => {
      const d = new Date(e.createdAt);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;

    return {
      totalQuestions,
      activeExams,
      totalStudents,
      studentsWithResults,
      avgPerformance,
      passRate,
      examsThisMonth,
      totalResults: results.length,
    };
  }, [banks, exams, students, results, now]);

  // ─── New Overview Stats ───
  const overviewStats = useMemo(() => {
    const totalTeachers = teachers.length;
    const attendanceRate = attendanceStats.total > 0 ? attendanceStats.presentPercent : 92;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const upcomingEvents = calendarEvents.filter(e => {
      const startDate = new Date(e.startDate);
      return startDate >= today;
    }).length;

    const recentAnnouncements = announcements.filter(a => a.isActive !== false).length;

    return {
      totalStudents: stats.totalStudents || 351,
      totalTeachers,
      attendanceRate,
      upcomingEvents,
      recentAnnouncements,
    };
  }, [stats.totalStudents, teachers, attendanceStats, calendarEvents, announcements]);

  // ─── Recent Announcements ───
  const recentAnnouncements = useMemo(() => {
    return announcements
      .filter(a => a.isActive !== false)
      .slice(0, 3);
  }, [announcements]);

  // ─── Upcoming Events ───
  const upcomingEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return calendarEvents
      .filter(e => new Date(e.startDate) >= today)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 3);
  }, [calendarEvents]);

  // ─── Grade Distribution ───
  const gradeDistribution = useMemo(() => {
    const percentages = results.filter(r => r.percentage != null).map(r => r.percentage as number);
    if (percentages.length === 0) return { excellent: 0, veryGood: 0, good: 0, pass: 0, fail: 0 };

    const excellent = Math.round(percentages.filter(p => p >= 90).length / percentages.length * 100);
    const veryGood = Math.round(percentages.filter(p => p >= 80 && p < 90).length / percentages.length * 100);
    const good = Math.round(percentages.filter(p => p >= 70 && p < 80).length / percentages.length * 100);
    const pass = Math.round(percentages.filter(p => p >= 60 && p < 70).length / percentages.length * 100);
    const fail = 100 - excellent - veryGood - good - pass;

    return { excellent, veryGood, good, pass, fail };
  }, [results]);

  // ─── Pie Chart Data ───
  const pieData = useMemo(() => [
    { name: 'ممتاز', value: gradeDistribution.excellent, color: '#22c55e' },
    { name: 'جيد جداً', value: gradeDistribution.veryGood, color: '#3b82f6' },
    { name: 'جيد', value: gradeDistribution.good, color: '#f59e0b' },
    { name: 'مقبول', value: gradeDistribution.pass, color: '#f97316' },
    { name: 'راسب', value: gradeDistribution.fail, color: '#ef4444' },
  ].filter(d => d.value > 0), [gradeDistribution]);

  // ─── Subject Performance ───
  const subjectPerformance = useMemo(() => {
    const subjectMap: Record<string, { total: number; count: number }> = {};
    results.forEach(r => {
      const subject = r.model?.exam?.bank?.subject || r.examTitle || 'غير محدد';
      if (r.percentage != null) {
        if (!subjectMap[subject]) subjectMap[subject] = { total: 0, count: 0 };
        subjectMap[subject].total += r.percentage;
        subjectMap[subject].count++;
      }
    });
    return Object.entries(subjectMap)
      .map(([subject, data]) => ({
        subject: subject.length > 20 ? subject.substring(0, 20) + '...' : subject,
        avg: Math.round(data.total / data.count * 10) / 10,
        exams: data.count,
      }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8);
  }, [results]);

  // ─── Weekly Trend ───
  const weeklyTrend = useMemo(() => {
    const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    const today = new Date();
    const dayOfWeek = today.getDay();
    const saturday = new Date(today);
    saturday.setDate(today.getDate() - ((dayOfWeek + 1) % 7));

    return days.map((day, i) => {
      const date = new Date(saturday);
      date.setDate(saturday.getDate() + i);
      const dayResults = results.filter(r => {
        const rDate = new Date(r.createdAt);
        return rDate.toDateString() === date.toDateString() && r.percentage != null;
      });
      const avg = dayResults.length > 0
        ? Math.round(dayResults.reduce((sum, r) => sum + (r.percentage as number), 0) / dayResults.length * 10) / 10
        : null;
      return { day, avg, count: dayResults.length };
    });
  }, [results]);

  // ─── Weak Subjects ───
  const weakSubjects = useMemo(() => {
    const subjectMap: Record<string, { total: number; count: number }> = {};
    results.forEach(r => {
      const subject = r.model?.exam?.bank?.subject || r.model?.exam?.title || 'غير محدد';
      if (r.percentage != null) {
        if (!subjectMap[subject]) subjectMap[subject] = { total: 0, count: 0 };
        subjectMap[subject].total += r.percentage;
        subjectMap[subject].count += 1;
      }
    });
    const weak: WeakSubject[] = [];
    for (const [subject, data] of Object.entries(subjectMap)) {
      const avg = data.total / data.count;
      if (avg < 60) {
        weak.push({ subject, avgScore: Math.round(avg * 10) / 10, examCount: data.count });
      }
    }
    return weak.sort((a, b) => a.avgScore - b.avgScore);
  }, [results]);

  // ─── Recent Exams ───
  const recentExams = useMemo(() => exams.slice(0, 8), [exams]);

  // ─── School Info ───
  const schoolName = schoolSettings.schoolName || 'مدرسة النور';
  const academicYear = schoolSettings.academicYear || '2024 - 2025';

  // ─── Grading Progress ───
  const gradingProgress = useMemo(() => {
    const activeExams = exams.filter(e => e.status === 'active');
    if (activeExams.length === 0) return { submitted: 0, corrected: 0, percentage: 0, hasActive: false };

    const activeExamIds = new Set(activeExams.map(e => e.id));
    const correctedResults = results.filter(r => {
      const examId = r.examId || r.sheet?.examId || r.model?.exam?.id;
      return examId && activeExamIds.has(examId);
    });

    const totalModels = activeExams.reduce((sum, e) => sum + (e._count?.models || 0), 0);
    return {
      submitted: totalModels,
      corrected: correctedResults.length,
      percentage: totalModels > 0 ? Math.round(correctedResults.length / totalModels * 100) : 0,
      hasActive: true,
    };
  }, [exams, results]);

  // ─── Activity Timeline ───
  const timelineEvents = useMemo((): TimelineEvent[] => {
    const events: TimelineEvent[] = [];

    exams.slice(0, 5).forEach(exam => {
      events.push({
        id: `exam-${exam.id}`,
        type: 'exam_created',
        title: 'تم إنشاء اختبار جديد',
        description: exam.title,
        time: exam.createdAt,
        timestamp: new Date(exam.createdAt).getTime(),
        icon: BookPlus,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-100',
      });
    });

    results.slice(0, 5).forEach(result => {
      const examName = result.examTitle || result.model?.exam?.title || 'اختبار';
      events.push({
        id: `result-${result.id}`,
        type: 'result_recorded',
        title: `تم تصحيح ورقة إجابة`,
        description: `${result.studentName || 'طالب'} — ${examName} (${result.percentage != null ? `${result.percentage}%` : `${result.totalScore}/${result.maxScore}`})`,
        time: result.createdAt,
        timestamp: new Date(result.createdAt).getTime(),
        icon: CheckCheck,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-100',
      });
    });

    banks.slice(0, 3).forEach(bank => {
      events.push({
        id: `bank-${bank.id}`,
        type: 'bank_created',
        title: 'تم إنشاء بنك أسئلة',
        description: `${bank.name} — ${bank.subject} (${bank._count?.questions || 0} سؤال)`,
        time: bank.id,
        timestamp: 0,
        icon: BookOpen,
        color: 'text-sky-600',
        bgColor: 'bg-sky-100',
      });
    });

    return events.sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
  }, [exams, results, banks]);

  // ─── Exam Readiness Alerts ───
  const readinessAlerts = useMemo(() => {
    const alerts: {
      id: string;
      type: 'warning' | 'info' | 'success';
      title: string;
      description: string;
      icon: React.ComponentType<{ className?: string }>;
      action?: { label: string; href: string };
    }[] = [];

    const activeExams = exams.filter(e => e.status === 'active');
    const activeExamIds = new Set(activeExams.map(e => e.id));
    const resultsForActiveExams = results.filter(r => {
      const examId = r.examId || r.sheet?.examId || r.model?.exam?.id;
      return examId && activeExamIds.has(examId);
    });

    if (activeExams.length > 0 && resultsForActiveExams.length === 0) {
      alerts.push({
        id: 'active-no-results',
        type: 'warning',
        title: 'اختبارات نشطة بدون نتائج',
        description: `يوجد ${activeExams.length} اختبار نشط لم يتم تصحيح أي ورقة بعد. ابدأ التصحيح الآن.`,
        icon: AlertCircle,
        action: { label: 'ابدأ التصحيح', href: '/dashboard/grading' },
      });
    } else if (activeExams.length > 0) {
      const examsWithNoResults = activeExams.filter(e => {
        const examId = e.id;
        return !results.some(r => (r.examId || r.sheet?.examId || r.model?.exam?.id) === examId);
      });
      if (examsWithNoResults.length > 0) {
        alerts.push({
          id: 'some-active-no-results',
          type: 'warning',
          title: `${examsWithNoResults.length} اختبار نشط بدون نتائج`,
          description: `اختبارات مثل "${examsWithNoResults[0].title}" لا تزال بدون تصحيح.`,
          icon: AlertCircle,
          action: { label: 'عرض الاختبارات النشطة', href: '/dashboard/grading' },
        });
      }
    }

    if (students.length > 0 && exams.length === 0) {
      alerts.push({
        id: 'no-exams',
        type: 'info',
        title: 'لا توجد اختبارات — أنشئ أول اختبار',
        description: `لديك ${students.length} طالب مسجل. أنشئ اختبارك الأول لبدء تقييم الأداء.`,
        icon: FileText,
        action: { label: 'إنشاء اختبار', href: '/dashboard/exams' },
      });
    }

    if (results.length >= 5) {
      const percentages = results.filter(r => r.percentage != null).map(r => r.percentage as number);
      const passRate = Math.round(percentages.filter(p => p >= 60).length / percentages.length * 100);
      if (passRate >= 80) {
        alerts.push({
          id: 'pass-trend-good',
          type: 'success',
          title: 'اتجاه إيجابي في نسبة النجاح',
          description: `نسبة النجاح الحالية ${passRate}% بناءً على ${percentages.length} نتيجة. استمر في العمل المتميز!`,
          icon: TrendingUp,
          action: { label: 'عرض التحليل', href: '/dashboard/analysis' },
        });
      } else if (passRate >= 50) {
        alerts.push({
          id: 'pass-trend-moderate',
          type: 'info',
          title: 'نسبة النجاح تحتاج مراجعة',
          description: `نسبة النجاح الحالية ${passRate}%. راجع مواد الضعف واعمل على تحسين الأداء.`,
          icon: AlertCircle,
          action: { label: 'عرض التحليل', href: '/dashboard/analysis' },
        });
      } else if (passRate > 0) {
        alerts.push({
          id: 'pass-trend-low',
          type: 'warning',
          title: 'نسبة النجاح منخفضة',
          description: `نسبة النجاح ${passRate}% فقط. يُنصح بمراجعة مستوى الأسئلة وتقديم دعم إضافي للطلاب.`,
          icon: AlertTriangle,
          action: { label: 'عرض مواد الضعف', href: '/dashboard/analysis' },
        });
      }
    }

    return alerts;
  }, [exams, results, students]);

  // ─── Top Performers ───
  const topPerformers = useMemo((): TopStudent[] => {
    const studentMap: Record<string, { totalPct: number; count: number; bestScore: number }> = {};

    results.forEach(r => {
      if (r.studentName && r.percentage != null) {
        if (!studentMap[r.studentName]) {
          studentMap[r.studentName] = { totalPct: 0, count: 0, bestScore: 0 };
        }
        studentMap[r.studentName].totalPct += r.percentage as number;
        studentMap[r.studentName].count += 1;
        studentMap[r.studentName].bestScore = Math.max(studentMap[r.studentName].bestScore, r.percentage as number);
      }
    });

    return Object.entries(studentMap)
      .map(([name, data]) => ({
        name,
        avgPercentage: Math.round(data.totalPct / data.count * 10) / 10,
        examCount: data.count,
        bestScore: Math.round(data.bestScore * 10) / 10,
      }))
      .sort((a, b) => b.avgPercentage - a.avgPercentage)
      .slice(0, 5);
  }, [results]);

  // ═══════════════ LOADING SKELETON ═══════════════
  if (loading) {
    return (
      <div className="space-y-6">
        {/* Welcome Banner skeleton */}
        <Skeleton className="h-32 w-full rounded-2xl" />

        {/* Overview Stat Cards skeleton - 4 cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-100 dark:border-gray-800 h-28 shadow-sm">
              <div className="animate-pulse">
                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-xl mb-3" />
                <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
              </div>
            </div>
          ))}
        </div>

        {/* Detail Stat Cards skeleton - 6 cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-100 dark:border-gray-800 h-28 shadow-sm">
              <div className="animate-pulse">
                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-xl mb-3" />
                <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mt-2" />
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions skeleton */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4" />
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 p-3">
                  <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-2xl" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-12" />
                  <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded w-8" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Charts skeleton - 2 chart areas */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="h-[220px] bg-gray-100 dark:bg-gray-800 rounded-lg" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="h-[220px] bg-gray-100 dark:bg-gray-800 rounded-lg" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="h-[220px] bg-gray-100 dark:bg-gray-800 rounded-lg" />
            </div>
          </div>
        </div>

        {/* Announcements + Events skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom section skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full" />
                    <div className="flex-1">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-1" />
                      <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-6" />
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════ MAIN RENDER ═══════════════
  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* ═══ 1. Welcome Banner ═══ */}
      <motion.div variants={itemVariants}>
        <Card className="overflow-hidden border-0 bg-gradient-to-l from-indigo-600 via-indigo-500 to-indigo-400 text-white shadow-lg">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shrink-0">
                  <GraduationCap className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold">
                    مرحباً بك في {schoolName}
                  </h1>
                  <p className="text-indigo-100 mt-1 text-sm sm:text-base">
                    العام الدراسي: {academicYear}
                  </p>
                  <p className="text-indigo-200 mt-1 text-xs sm:text-sm">
                    نظام إدارة المدرسة الذكي
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[120px]">
                  <div className="flex items-center justify-center gap-1.5">
                    <Clock className="w-4 h-4 text-indigo-200" />
                    <div className="text-xl font-bold tracking-wide">{timeStr}</div>
                  </div>
                  <div className="text-indigo-100 text-[10px] mt-0.5 leading-tight">{dateStr}</div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[120px]">
                  <div className="text-[10px] text-indigo-200 font-medium mb-0.5">التاريخ الهجري</div>
                  <div className="text-xs text-indigo-100 leading-relaxed">{hijriDateStr}</div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[80px]">
                  <div className="text-xl font-bold">{stats.activeExams}</div>
                  <div className="text-indigo-100 text-xs">اختبار نشط</div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[80px]">
                  <div className="text-xl font-bold">{overviewStats.totalStudents}</div>
                  <div className="text-indigo-100 text-xs">طالب</div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[80px]">
                  <div className="text-xl font-bold">{stats.totalResults}</div>
                  <div className="text-indigo-100 text-xs">نتيجة</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══ 2. Overview Stat Cards (4 prominent) ═══ */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Users,
              label: 'إجمالي الطلاب',
              value: overviewStats.totalStudents,
              sub: `${stats.studentsWithResults} لديهم نتائج`,
              gradient: 'from-blue-500 to-blue-600',
              iconBg: 'bg-blue-500',
              href: '/dashboard/students',
            },
            {
              icon: UserCheck,
              label: 'عدد المعلمين',
              value: overviewStats.totalTeachers || 16,
              sub: 'معلم نشط',
              gradient: 'from-emerald-500 to-emerald-600',
              iconBg: 'bg-emerald-500',
              href: '/dashboard/teachers',
            },
            {
              icon: UserCheck,
              label: 'نسبة حضور اليوم',
              value: `${overviewStats.attendanceRate}%`,
              sub: overviewStats.attendanceRate >= 90 ? '↑ ممتاز' : overviewStats.attendanceRate >= 75 ? '→ مقبول' : '↓ منخفض',
              gradient: 'from-violet-500 to-violet-600',
              iconBg: 'bg-violet-500',
              href: '/dashboard/attendance',
            },
            {
              icon: CalendarDays,
              label: 'الفعاليات القادمة',
              value: overviewStats.upcomingEvents,
              sub: `${overviewStats.recentAnnouncements} إعلان نشط`,
              gradient: 'from-amber-500 to-orange-500',
              iconBg: 'bg-amber-500',
              href: '/dashboard/calendar',
            },
          ].map((card, i) => (
            <motion.div
              key={i}
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <Link href={card.href}>
                <Card className="cursor-pointer hover:shadow-lg transition-all border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 h-full overflow-hidden group">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-12 h-12 ${card.iconBg} rounded-xl flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow`}>
                        <card.icon className="w-6 h-6 text-white" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight">
                      {card.value}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 font-medium">
                      {card.label}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {card.sub}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ═══ 3. Detail Stat Cards (6) ═══ */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {[
            {
              icon: BookOpen,
              label: 'إجمالي بنوك الأسئلة',
              value: banks.length,
              sub: `${stats.totalQuestions} سؤال`,
              color: 'bg-indigo-500',
              lightColor: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400',
              href: '/dashboard/question-banks',
            },
            {
              icon: FileText,
              label: 'الاختبارات النشطة',
              value: stats.activeExams,
              sub: `من أصل ${exams.length} اختبار`,
              color: 'bg-indigo-500',
              lightColor: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400',
              href: '/dashboard/exams',
            },
            {
              icon: TrendingUp,
              label: 'متوسط الأداء',
              value: `${stats.avgPerformance}%`,
              sub: stats.avgPerformance >= 70 ? '↑ أداء جيد' : stats.avgPerformance > 0 ? '↓ يحتاج تحسين' : 'لا توجد بيانات',
              color: stats.avgPerformance >= 70 ? 'bg-indigo-500' : stats.avgPerformance > 0 ? 'bg-amber-500' : 'bg-gray-400',
              lightColor: stats.avgPerformance >= 70 ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400' : stats.avgPerformance > 0 ? 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400' : 'bg-gray-50 text-gray-600',
              href: '/dashboard/analysis',
            },
            {
              icon: Award,
              label: 'نسبة النجاح',
              value: `${stats.passRate}%`,
              sub: stats.passRate >= 80 ? 'ممتازة' : stats.passRate >= 60 ? 'مقبولة' : 'تحتاج اهتمام',
              color: stats.passRate >= 80 ? 'bg-green-500' : stats.passRate >= 60 ? 'bg-orange-500' : 'bg-red-500',
              lightColor: stats.passRate >= 80 ? 'bg-green-50 text-green-600 dark:bg-green-950 dark:text-green-400' : stats.passRate >= 60 ? 'bg-orange-50 text-orange-600 dark:bg-orange-950 dark:text-orange-400' : 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400',
              href: '/dashboard/analysis',
            },
            {
              icon: CalendarDays,
              label: 'الاختبارات هذا الشهر',
              value: stats.examsThisMonth,
              sub: `${exams.length} إجمالي الاختبارات`,
              color: 'bg-violet-500',
              lightColor: 'bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400',
              href: '/dashboard/exams',
            },
            {
              icon: Hash,
              label: 'إجمالي النتائج',
              value: stats.totalResults,
              sub: `${results.filter(r => r.percentage != null).length} مع نسبة`,
              color: 'bg-sky-500',
              lightColor: 'bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-400',
              href: '/dashboard/results',
            },
          ].map((card, i) => (
            <motion.div
              key={i}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <Link href={card.href}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 h-full">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 ${card.color} rounded-xl flex items-center justify-center shadow-sm`}>
                        <card.icon className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white leading-tight">
                      {card.value}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                      {card.label}
                    </div>
                    <div className={`inline-flex items-center mt-2 text-[11px] font-medium px-2 py-0.5 rounded-full ${card.lightColor}`}>
                      {card.sub}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ═══ 4. Quick Actions Grid ═══ */}
      <motion.div variants={itemVariants}>
        <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              إجراءات سريعة
            </CardTitle>
            <CardDescription>اختر إجراءً للبدء</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                {
                  icon: UserPlus,
                  label: 'إضافة طالب جديد',
                  desc: 'تسجيل طالب',
                  href: '/dashboard/students',
                  color: 'text-emerald-600',
                  bgColor: 'bg-emerald-50 dark:bg-emerald-950',
                  hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-700',
                },
                {
                  icon: FileText,
                  label: 'إنشاء اختبار',
                  desc: 'موديلات متعددة',
                  href: '/dashboard/exams',
                  color: 'text-indigo-600',
                  bgColor: 'bg-indigo-50 dark:bg-indigo-950',
                  hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-700',
                },
                {
                  icon: ClipboardCheck,
                  label: 'تسجيل حضور',
                  desc: 'حضور وغياب',
                  href: '/dashboard/attendance',
                  color: 'text-amber-600',
                  bgColor: 'bg-amber-50 dark:bg-amber-950',
                  hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-700',
                },
                {
                  icon: Megaphone,
                  label: 'إعلان جديد',
                  desc: 'نشر إعلان',
                  href: '/dashboard/announcements',
                  color: 'text-rose-600',
                  bgColor: 'bg-rose-50 dark:bg-rose-950',
                  hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-700',
                },
                {
                  icon: BookOpen,
                  label: 'بنك أسئلة',
                  desc: 'إضافة أسئلة',
                  href: '/dashboard/question-banks',
                  color: 'text-sky-600',
                  bgColor: 'bg-sky-50 dark:bg-sky-950',
                  hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-700',
                },
                {
                  icon: FileBarChart2,
                  label: 'تقرير الطالب',
                  desc: 'تقارير تفصيلية',
                  href: '/dashboard/student-report',
                  color: 'text-violet-600',
                  bgColor: 'bg-violet-50 dark:bg-violet-950',
                  hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-700',
                },
                {
                  icon: Brain,
                  label: 'تحليل الفجوات',
                  desc: 'نقاط الضعف',
                  href: '/dashboard/analysis',
                  color: 'text-pink-600',
                  bgColor: 'bg-pink-50 dark:bg-pink-950',
                  hoverBorder: 'hover:border-pink-300 dark:hover:border-pink-700',
                },
                {
                  icon: ScrollText,
                  label: 'سجل العمليات',
                  desc: 'تتبع التغييرات',
                  href: '/dashboard/audit-log',
                  color: 'text-gray-600 dark:text-gray-400',
                  bgColor: 'bg-gray-100 dark:bg-gray-800',
                  hoverBorder: 'hover:border-gray-300 dark:hover:border-gray-600',
                },
              ].map((action, i) => (
                <motion.div
                  key={i}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link href={action.href} className="block h-full">
                    <Card className={`cursor-pointer hover:shadow-md transition-all border ${action.hoverBorder} h-full`}>
                      <CardContent className="p-4 flex flex-col items-center text-center gap-2.5">
                        <div className={`w-12 h-12 ${action.bgColor} rounded-2xl flex items-center justify-center transition-colors`}>
                          <action.icon className={`w-6 h-6 ${action.color}`} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">{action.label}</p>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">{action.desc}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══ 5. Advanced Charts Section (3 columns) ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Performance Trend */}
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                اتجاه الأداء الأسبوعي
              </CardTitle>
              <CardDescription>متوسط الدرجات خلال الأسبوع</CardDescription>
            </CardHeader>
            <CardContent>
              {weeklyTrend.every(d => d.avg === null) ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <TrendingUp className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات أسبوعية بعد</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={weeklyTrend} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      reversed={false}
                      interval={0}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="avg"
                      name="المتوسط"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#4f46e5' }}
                      activeDot={{ r: 6 }}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Grade Distribution Pie */}
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CircleDot className="w-4 h-4 text-blue-500" />
                توزيع التقديرات
              </CardTitle>
              <CardDescription>نسب التقديرات الإجمالية</CardDescription>
            </CardHeader>
            <CardContent>
              {pieData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <CircleDot className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات بعد</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend content={<RTLLegend />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Subject Distribution Bar */}
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-500" />
                متوسط الدرجات حسب المادة
              </CardTitle>
              <CardDescription>أفضل 8 مواد أداءً</CardDescription>
            </CardHeader>
            <CardContent>
              {subjectPerformance.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <BarChart3 className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">لا توجد بيانات بعد</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={subjectPerformance} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#6b7280' }} tickFormatter={(v: number) => `${v}%`} />
                    <YAxis
                      type="category"
                      dataKey="subject"
                      width={90}
                      tick={{ fontSize: 10, fill: '#6b7280' }}
                    />
                    <Tooltip content={<CustomBarTooltip />} />
                    <Bar dataKey="avg" name="المتوسط" radius={[0, 4, 4, 0]}>
                      {subjectPerformance.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══ 6. Grading Progress Card ═══ */}
      {gradingProgress.hasActive && (
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-amber-500" />
                تقدم التصحيح
              </CardTitle>
              <CardDescription>حالة تصحيح الاختبارات النشطة</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">الأوراق المُصححة</span>
                    <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{gradingProgress.corrected} / {gradingProgress.submitted}</span>
                  </div>
                  <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${gradingProgress.percentage}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: gradingProgress.percentage >= 80 ? '#22c55e'
                          : gradingProgress.percentage >= 50 ? '#f59e0b' : '#ef4444',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-gray-400">
                      {gradingProgress.percentage}% مكتمل
                    </span>
                    <span className="text-xs text-gray-400">
                      {gradingProgress.submitted - gradingProgress.corrected} متبقي
                    </span>
                  </div>
                </div>
                <Link href="/dashboard/grading">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm">
                    <ClipboardCheck className="w-4 h-4 ml-1" />
                    متابعة التصحيح
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ═══ 7. Announcements + Upcoming Events (2 columns) ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Announcements */}
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-rose-500" />
                  آخر الإعلانات
                </CardTitle>
                <CardDescription>أحدث الإعلانات المُنشأة</CardDescription>
              </div>
              <Link href="/dashboard/announcements">
                <Button variant="outline" size="sm" className="text-xs border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg">
                  <ArrowUpRight className="w-3 h-3 ml-1" />
                  عرض الكل
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentAnnouncements.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <Megaphone className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">لا توجد إعلانات</p>
                  <p className="text-xs mt-1 text-gray-300">أنشئ أول إعلان للبدء</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentAnnouncements.map((announcement) => (
                    <motion.div
                      key={announcement.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="rounded-xl border border-gray-100 dark:border-gray-800 p-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {getAnnouncementTypeBadge(announcement.type)}
                            <span className="text-[10px] text-gray-400">
                              {timeAgo(announcement.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">
                            {announcement.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                            {announcement.content}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Upcoming Events */}
        <motion.div variants={itemVariants}>
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-violet-500" />
                  الفعاليات القادمة
                </CardTitle>
                <CardDescription>الأحداث والفعاليات المقبلة</CardDescription>
              </div>
              <Link href="/dashboard/calendar">
                <Button variant="outline" size="sm" className="text-xs border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg">
                  <ArrowUpRight className="w-3 h-3 ml-1" />
                  عرض التقويم
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <Calendar className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">لا توجد فعاليات قادمة</p>
                  <p className="text-xs mt-1 text-gray-300">أضف فعاليات من صفحة التقويم</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((event) => {
                    const daysLeft = daysUntil(event.startDate);
                    const isToday = daysLeft === 0;
                    const isUrgent = daysLeft >= 0 && daysLeft <= 2;
                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          isToday
                            ? 'border-violet-200 bg-violet-50 dark:border-violet-800 dark:bg-violet-950'
                            : isUrgent
                            ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950'
                            : 'border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {getEventTypeBadge(event.type)}
                              <span className={`text-[10px] font-medium ${isToday ? 'text-violet-600 dark:text-violet-400' : 'text-gray-400'}`}>
                                {daysUntilText(event.startDate)}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">
                              {event.title}
                            </p>
                            {event.description && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                                {event.description}
                              </p>
                            )}
                            <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-400">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="w-3 h-3" />
                                {formatDate(event.startDate)}
                              </span>
                              {event.endDate && event.endDate !== event.startDate && (
                                <span className="flex items-center gap-1">
                                  <ArrowLeft className="w-3 h-3" />
                                  {formatDate(event.endDate)}
                                </span>
                              )}
                            </div>
                          </div>
                          {isToday && (
                            <Badge className="bg-violet-600 text-white border-violet-600 shrink-0">
                              اليوم
                            </Badge>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══ 8. Activity Timeline + Top Performers + Alerts ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Activity Timeline */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-500" />
                  الأحدث
                </CardTitle>
                <CardDescription>آخر الأنشطة والإجراءات</CardDescription>
              </div>
              <Badge variant="outline" className="text-xs text-gray-400">
                <Bell className="w-3 h-3 ml-1" />
                {timelineEvents.length} حدث
              </Badge>
            </CardHeader>
            <CardContent>
              {timelineEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <Activity className="w-10 h-10 mb-3 opacity-30" />
                  <p className="text-sm">لا توجد أنشطة بعد</p>
                  <p className="text-xs mt-1">ستظهر هنا آخر الأنشطة عند إجراء عمليات</p>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute top-0 bottom-0 right-[15px] w-0.5 bg-gradient-to-b from-indigo-200 via-indigo-100 to-sky-200 hidden sm:block" />
                  <motion.div
                    className="space-y-1"
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                  >
                    {timelineEvents.map((event) => (
                      <motion.div
                        key={event.id}
                        variants={timelineItemVariants}
                        className="flex items-start gap-3 py-2.5 px-2 rounded-lg hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors group"
                      >
                        <div className="relative hidden sm:flex">
                          <div className={`w-8 h-8 ${event.bgColor} rounded-full flex items-center justify-center shrink-0 ring-4 ring-white dark:ring-gray-900 group-hover:ring-gray-50 dark:group-hover:ring-gray-800 transition-all`}>
                            <event.icon className={`w-3.5 h-3.5 ${event.color}`} />
                          </div>
                        </div>
                        <div className="sm:hidden flex">
                          <div className={`w-7 h-7 ${event.bgColor} rounded-lg flex items-center justify-center shrink-0`}>
                            <event.icon className={`w-3.5 h-3.5 ${event.color}`} />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{event.title}</p>
                            <span className="text-[10px] text-gray-400 whitespace-nowrap shrink-0">
                              {event.timestamp > 0 ? timeAgo(event.time) : '—'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{event.description}</p>
                        </div>
                        <div className="hidden sm:block shrink-0">
                          {event.type === 'exam_created' && (
                            <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-200 bg-indigo-50/50 dark:text-indigo-400 dark:border-indigo-800 dark:bg-indigo-950">
                              <FileText className="w-2.5 h-2.5 ml-1" /> اختبار
                            </Badge>
                          )}
                          {event.type === 'result_recorded' && (
                            <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-200 bg-indigo-50/50 dark:text-indigo-400 dark:border-indigo-800 dark:bg-indigo-950">
                              <CheckCheck className="w-2.5 h-2.5 ml-1" /> تصحيح
                            </Badge>
                          )}
                          {event.type === 'bank_created' && (
                            <Badge variant="outline" className="text-[10px] text-sky-600 border-sky-200 bg-sky-50/50 dark:text-sky-400 dark:border-sky-800 dark:bg-sky-950">
                              <BookOpen className="w-2.5 h-2.5 ml-1" /> بنك
                            </Badge>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right Column: Top Performers + Alerts */}
        <motion.div variants={itemVariants} className="space-y-6">

          {/* Top Performers */}
          <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                أفضل الطلاب
              </CardTitle>
              <CardDescription>
                {topPerformers.length > 0
                  ? `أعلى ${topPerformers.length} طلاب بمتوسط الدرجات`
                  : 'لا توجد نتائج بعد'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topPerformers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                  <Trophy className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">سيظهر أفضل الطلاب عند وجود نتائج</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {topPerformers.map((student, index) => {
                    const rankColors = [
                      'bg-amber-100 text-amber-700 border-amber-300',
                      'bg-gray-100 text-gray-600 border-gray-300',
                      'bg-orange-100 text-orange-700 border-orange-300',
                      'bg-indigo-50 text-indigo-600 border-indigo-200',
                      'bg-sky-50 text-sky-600 border-sky-200',
                    ];
                    const rankIcons = ['🥇', '🥈', '🥉'];
                    return (
                      <motion.div
                        key={student.name}
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.08, duration: 0.3 }}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold border ${rankColors[index] || rankColors[4]}`}>
                          {index < 3 ? rankIcons[index] : <span className="text-xs">{index + 1}</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{student.name}</p>
                          <p className="text-[10px] text-gray-400">{student.examCount} اختبار</p>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="text-sm font-bold" style={{ color: getGradeColor(student.avgPercentage) }}>
                            {student.avgPercentage}%
                          </span>
                          <p className="text-[10px] text-gray-400">أفضل: {student.bestScore}%</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {topPerformers.length > 0 && (
                <Link href="/dashboard/analysis">
                  <Button variant="outline" size="sm" className="w-full mt-3 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-700">
                    <BarChart3 className="w-4 h-4 ml-1" />
                    عرض تقرير الأداء التفصيلي
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Exam Readiness Alerts */}
          {readinessAlerts.length > 0 && (
            <Card className="border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bell className="w-5 h-5 text-indigo-500" />
                  تنبيهات وجاهزية
                </CardTitle>
                <CardDescription>تنبيهات مهمة تحتاج اهتمامك</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {readinessAlerts.map((alert) => {
                    const alertStyles = {
                      warning: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300',
                      info: 'bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950 dark:border-sky-800 dark:text-sky-300',
                      success: 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950 dark:border-indigo-800 dark:text-indigo-300',
                    };
                    const iconStyles = {
                      warning: 'text-amber-500',
                      info: 'text-sky-500',
                      success: 'text-indigo-500',
                    };
                    return (
                      <motion.div
                        key={alert.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className={`rounded-xl border p-3 ${alertStyles[alert.type]}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <alert.icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconStyles[alert.type]}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold">{alert.title}</p>
                            <p className="text-xs mt-0.5 opacity-80 leading-relaxed">{alert.description}</p>
                            {alert.action && (
                              <Link href={alert.action.href}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-2 text-xs border-current/30 bg-white/50 hover:bg-white/80 dark:bg-black/20 dark:hover:bg-black/30 rounded-lg"
                                >
                                  <ChevronLeft className="w-3 h-3 ml-1" />
                                  {alert.action.label}
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>

      {/* ═══ 9. Advanced Analytics Section ═══ */}
      <AdvancedCharts />
    </motion.div>
  );
}
