'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, Plus, Trash2, Layers, ArrowLeft, Sparkles, Loader2, Search, Users, Info, Filter, X, GraduationCap, CalendarDays, BookOpen, ClipboardList, BookMarked } from 'lucide-react';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────
interface Exam {
  id: string;
  title: string;
  bankId: string;
  bank?: { name: string; subject?: string };
  modelsCount: number;
  tfCount: number;
  mcCount: number;
  essayCount: number;
  status: string;
  grade?: string;
  semester?: string;
  examType?: string;
  models?: { studentName: string | null }[];
  _count?: { models: number };
  linkedStudentsCount?: number;
  createdAt?: string;
}

interface Bank {
  id: string;
  name: string;
  subject: string;
  grade?: string;
  semester?: string;
  examType?: string;
  subjectId?: string;
  _count?: { questions: number };
}

interface SchoolSubject {
  id: string;
  name: string;
  nameEn?: string;
  grades: string;
  isCore: boolean;
}

const gradeShort: Record<string, string> = {
  'الصف السابع': 'سابع',
  'الصف الثامن': 'ثامن',
  'الأول الثانوي': 'أول ثانوي',
  'الثاني الثانوي': 'ثاني ثانوي',
};

// ── Helper: Badge colors ──────────────────────────────────────
const examTypeColors: Record<string, string> = {
  'شهري': 'bg-amber-100 text-amber-700 border-amber-200',
  'نصفي': 'bg-sky-100 text-sky-700 border-sky-200',
  'نهائي': 'bg-rose-100 text-rose-700 border-rose-200',
};

const semesterColors: Record<string, string> = {
  'النصف الأول': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'النصف الثاني': 'bg-violet-100 text-violet-700 border-violet-200',
};

// ── Main Page ─────────────────────────────────────────────────
export default function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [allBanks, setAllBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [useAI, setUseAI] = useState(true);
  const [creating, setCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [students, setStudents] = useState<{ id: string; name: string; studentId?: string | null }[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [assignStudents, setAssignStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');

  // Page-level filter state
  const [filterGrade, setFilterGrade] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterExamType, setFilterExamType] = useState('');
  const [filterTrack, setFilterTrack] = useState('');

  // Dialog form cascading state
  const [dlgGrade, setDlgGrade] = useState('');
  const [dlgTrack, setDlgTrack] = useState('');
  const [dlgSemester, setDlgSemester] = useState('');
  const [dlgExamType, setDlgExamType] = useState('');
  const [dlgSubjectId, setDlgSubjectId] = useState('');
  const [dlgBankId, setDlgBankId] = useState('');
  const [dlgTitle, setDlgTitle] = useState('');

  const [dlgSubjects, setDlgSubjects] = useState<SchoolSubject[]>([]);
  const [dlgFilteredBanks, setDlgFilteredBanks] = useState<Bank[]>([]);
  const [dlgLoadingSubjects, setDlgLoadingSubjects] = useState(false);
  const [dlgLoadingBanks, setDlgLoadingBanks] = useState(false);

  const [form, setForm] = useState({
    modelsCount: '3',
    tfCount: '10',
    mcCount: '20',
    essayCount: '0',
    essayMaxScore: '5',
  });

  // ── Fetch exams ──
  const fetchExams = useCallback(async (grade?: string, semester?: string, examType?: string) => {
    try {
      const params = new URLSearchParams();
      if (grade) params.set('grade', grade);
      if (semester) params.set('semester', semester);
      if (examType) params.set('examType', examType);
      const query = params.toString();
      const res = await fetch(`/api/exams${query ? '?' + query : ''}`);
      if (res.ok) setExams(await res.json());
    } catch {}
  }, []);

  // ── Initial load ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [eRes, bRes] = await Promise.all([fetch('/api/exams'), fetch('/api/question-banks')]);
        if (!cancelled) {
          if (eRes.ok) setExams(await eRes.json());
          if (bRes.ok) setAllBanks(await bRes.json());
        }
      } catch {}
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Page filter: re-fetch exams when filters change ──
  useEffect(() => {
    fetchExams(
      filterGrade || undefined,
      filterSemester || undefined,
      filterExamType || undefined
    );
  }, [filterGrade, filterSemester, filterExamType, fetchExams]);

  // ── Dialog: fetch subjects when grade changes ──
  useEffect(() => {
    if (dlgGrade) {
      setDlgLoadingSubjects(true);
      fetch(`/api/filters?type=subjects&grade=${encodeURIComponent(dlgGrade)}`)
        .then(r => r.ok ? r.json() : [])
        .then((data: SchoolSubject[]) => {
          setDlgSubjects(Array.isArray(data) ? data : []);
          if (data && !data.some(s => s.id === dlgSubjectId)) {
            setDlgSubjectId('');
          }
        })
        .catch(() => setDlgSubjects([]))
        .finally(() => setDlgLoadingSubjects(false));
    } else {
      setDlgSubjects([]);
      setDlgSubjectId('');
    }
  }, [dlgGrade, dlgTrack]);

  // ── Dialog: fetch filtered banks when grade/semester/examType/subjectId changes ──
  useEffect(() => {
    if (dlgGrade) {
      setDlgLoadingBanks(true);
      const params = new URLSearchParams();
      params.set('grade', dlgGrade);
      if (dlgSemester) params.set('semester', dlgSemester);
      if (dlgExamType) params.set('examType', dlgExamType);
      if (dlgSubjectId) params.set('subjectId', dlgSubjectId);
      fetch(`/api/question-banks?${params.toString()}`)
        .then(r => r.ok ? r.json() : [])
        .then((data: Bank[]) => {
          setDlgFilteredBanks(Array.isArray(data) ? data : []);
          if (data && !data.some(b => b.id === dlgBankId)) {
            setDlgBankId('');
          }
        })
        .catch(() => setDlgFilteredBanks([]))
        .finally(() => setDlgLoadingBanks(false));
    } else {
      setDlgFilteredBanks([]);
      setDlgBankId('');
    }
  }, [dlgGrade, dlgSemester, dlgExamType, dlgSubjectId]);

  // ── Dialog: auto-generate title when fields change ──
  useEffect(() => {
    if (dlgBankId) {
      const bank = dlgFilteredBanks.find(b => b.id === dlgBankId);
      if (bank) {
        const parts = [];
        if (dlgExamType) parts.push('اختبار ' + dlgExamType);
        else parts.push('اختبار');
        parts.push(bank.subject);
        if (bank.grade) parts.push(bank.grade);
        setDlgTitle(parts.join(' - '));
        return;
      }
    }
    if (dlgGrade && dlgSubjectId) {
      const subject = dlgSubjects.find(s => s.id === dlgSubjectId);
      if (subject) {
        const parts = [];
        if (dlgExamType) parts.push('اختبار ' + dlgExamType);
        else parts.push('اختبار');
        parts.push(subject.name);
        parts.push(gradeShort[dlgGrade] || dlgGrade);
        setDlgTitle(parts.join(' - '));
        return;
      }
    }
    setDlgTitle('');
  }, [dlgBankId, dlgGrade, dlgSemester, dlgExamType, dlgSubjectId, dlgFilteredBanks, dlgSubjects]);

  // ── Load students when dialog opens ──
  useEffect(() => {
    if (dialogOpen) {
      setStudentsLoading(true);
      fetch('/api/students')
        .then(res => res.ok ? res.json() : [])
        .then(data => setStudents(Array.isArray(data) ? data : []))
        .catch(() => setStudents([]))
        .finally(() => setStudentsLoading(false));
    } else {
      setAssignStudents(false);
      setSelectedStudentIds([]);
      setStudentSearch('');
      // Reset dialog form
      setDlgGrade('');
      setDlgTrack('');
      setDlgSemester('');
      setDlgExamType('');
      setDlgSubjectId('');
      setDlgBankId('');
      setDlgTitle('');
      setDlgSubjects([]);
      setDlgFilteredBanks([]);
    }
  }, [dialogOpen]);

  useEffect(() => {
    if (assignStudents && selectedStudentIds.length > 0) {
      setForm(prev => ({ ...prev, modelsCount: String(selectedStudentIds.length) }));
    }
  }, [selectedStudentIds, assignStudents]);

  // ── Student selection helpers ──
  const toggleStudent = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const selectAllStudents = () => {
    const filtered = students.filter(s =>
      !studentSearch ||
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.studentId && s.studentId.includes(studentSearch))
    );
    const allSelected = filtered.every(s => selectedStudentIds.includes(s.id));
    if (allSelected) {
      setSelectedStudentIds(prev => prev.filter(id => !filtered.some(s => s.id === id)));
    } else {
      const newIds = filtered.filter(s => !selectedStudentIds.includes(s.id)).map(s => s.id);
      setSelectedStudentIds(prev => [...prev, ...newIds]);
    }
  };

  const filteredStudents = students.filter(s =>
    !studentSearch ||
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    (s.studentId && s.studentId.includes(studentSearch))
  );

  const filteredExams = exams.filter(e => {
    const q = searchQuery.toLowerCase();
    return e.title.toLowerCase().includes(q);
  });

  // ── Create exam ──
  const handleCreate = async () => {
    if (!dlgTitle.trim() || !dlgBankId) return toast.error('العنوان وبنك الأسئلة مطلوبان');
    if (assignStudents && selectedStudentIds.length === 0) return toast.error('يرجى اختيار طالب واحد على الأقل');
    setCreating(true);
    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: dlgTitle.trim(),
          bankId: dlgBankId,
          modelsCount: assignStudents ? selectedStudentIds.length : parseInt(form.modelsCount),
          tfCount: parseInt(form.tfCount),
          mcCount: parseInt(form.mcCount),
          essayCount: parseInt(form.essayCount),
          essayMaxScore: parseFloat(form.essayMaxScore),
          useAI,
          grade: dlgGrade || undefined,
          semester: dlgSemester || undefined,
          examType: dlgExamType || undefined,
          ...(assignStudents ? { studentIds: selectedStudentIds } : {}),
        }),
      });
      if (res.ok) {
        toast.success(useAI
          ? 'تم إنشاء الاختبار بنجاح مع أسئلة فريدة لكل نموذج!'
          : 'تم إنشاء الاختبار بنجاح'
        );
        setDialogOpen(false);
        setForm({ modelsCount: '3', tfCount: '10', mcCount: '20', essayCount: '0', essayMaxScore: '5' });
        setAssignStudents(false);
        setSelectedStudentIds([]);
        fetchExams(
          filterGrade || undefined,
          filterSemester || undefined,
          filterExamType || undefined
        );
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الإنشاء');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '';
      toast.error('حدث خطأ: ' + msg);
    } finally {
      setCreating(false);
    }
  };

  // ── Delete exam ──
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/exams/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الاختبار');
        setExams(exams.filter(e => e.id !== id));
      } else {
        toast.error('فشل في حذف الاختبار');
      }
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    }
  };

  const statusLabel = (s: string) => s === 'active' ? 'نشط' : s === 'draft' ? 'مسودة' : 'مغلق';
  const statusVariant = (s: string) => s === 'active' ? 'default' : s === 'draft' ? 'secondary' : 'outline';

  const getCreatingText = () => {
    if (assignStudents) {
      const base = 'جاري إنشاء ' + selectedStudentIds.length + ' نموذج للطلاب';
      return useAI ? base + ' بالذكاء الاصطناعي...' : base + '...';
    }
    return useAI ? 'جاري إنشاء النماذج بالذكاء الاصطناعي...' : 'جاري الإنشاء...';
  };

  const getButtonText = () => {
    if (assignStudents) return 'إنشاء الاختبار (' + selectedStudentIds.length + ' طالب)';
    return 'إنشاء الاختبار';
  };

  const formatBadge = (text?: string | null, colors?: Record<string, string>) => {
    if (!text) return null;
    const c = colors || {};
    const cls = c[text] || 'bg-gray-100 text-gray-600 border-gray-200';
    return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${cls}`}>{text}</span>;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const hasFilters = filterGrade || filterSemester || filterExamType;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">الاختبارات</h1>
          <p className="text-gray-500 mt-1">إنشاء وإدارة الاختبارات والنماذج</p>
        </div>
      </div>

      {/* Filter Section */}
      <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <Filter className="w-4 h-4" />
            <span>تصفية الاختبارات</span>
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-gray-500 hover:text-red-500 gap-1"
              onClick={() => { setFilterGrade(''); setFilterSemester(''); setFilterExamType(''); setFilterTrack(''); }}
            >
              <X className="w-3 h-3" />
              مسح الكل
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Grade */}
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500 flex items-center gap-1">
              <GraduationCap className="w-3 h-3" />
              الصف
            </Label>
            <Select value={filterGrade} onValueChange={(v) => { setFilterGrade(v); setFilterTrack(''); }}>
              <SelectTrigger className="h-9 text-sm rounded-xl">
                <SelectValue placeholder="اختر الصف" />
              </SelectTrigger>
              <SelectContent>
                {['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'].map(g => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Track */}
          {(filterGrade === 'الأول الثانوي' || filterGrade === 'الثاني الثانوي') && (
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-500">الشعبة</Label>
              <Select value={filterTrack} onValueChange={setFilterTrack}>
                <SelectTrigger className="h-9 text-sm rounded-xl">
                  <SelectValue placeholder="علمي / أدبي" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="علمي">علمي</SelectItem>
                  <SelectItem value="أدبي">أدبي</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Semester */}
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500 flex items-center gap-1">
              <CalendarDays className="w-3 h-3" />
              الفصل الدراسي
            </Label>
            <Select value={filterSemester} onValueChange={setFilterSemester}>
              <SelectTrigger className="h-9 text-sm rounded-xl">
                <SelectValue placeholder="الفصل الدراسي" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="النصف الأول">النصف الأول</SelectItem>
                <SelectItem value="النصف الثاني">النصف الثاني</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Exam Type */}
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500 flex items-center gap-1">
              <ClipboardList className="w-3 h-3" />
              نوع الاختبار
            </Label>
            <Select value={filterExamType} onValueChange={setFilterExamType}>
              <SelectTrigger className="h-9 text-sm rounded-xl">
                <SelectValue placeholder="نوع الاختبار" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="شهري">شهري</SelectItem>
                <SelectItem value="نصفي">نصفي</SelectItem>
                <SelectItem value="نهائي">نهائي</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Search */}
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500 flex items-center gap-1">
              <Search className="w-3 h-3" />
              بحث
            </Label>
            <div className="relative">
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ابحث في الاختبارات..."
                className="h-9 text-sm pr-8 rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Create button */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger asChild>
          <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl gap-2">
            <Plus className="w-4 h-4" />
            اختبار جديد
          </Button>
        </DialogTrigger>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-teal-100 flex items-center justify-center">
                <Plus className="w-4 h-4 text-teal-600" />
              </div>
              إنشاء اختبار جديد
            </DialogTitle>
            <DialogDescription className="sr-only">إنشاء اختبار جديد مع نماذج متعددة</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {/* Step 1: Cascading selectors */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
              <p className="text-xs font-medium text-gray-500">المعلومات الأساسية</p>

              {/* Grade */}
              <div className="space-y-1.5">
                <Label className="text-sm">الصف</Label>
                <Select value={dlgGrade} onValueChange={(v) => { setDlgGrade(v); setDlgTrack(''); }}>
                  <SelectTrigger className="h-10 rounded-xl">
                    <SelectValue placeholder="اختر الصف" />
                  </SelectTrigger>
                  <SelectContent>
                    {['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'].map(g => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Track */}
              {(dlgGrade === 'الأول الثانوي' || dlgGrade === 'الثاني الثانوي') && (
                <div className="space-y-1.5">
                  <Label className="text-sm">الشعبة</Label>
                  <Select value={dlgTrack} onValueChange={setDlgTrack}>
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue placeholder="علمي / أدبي" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="علمي">علمي</SelectItem>
                      <SelectItem value="أدبي">أدبي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {/* Semester */}
                <div className="space-y-1.5">
                  <Label className="text-sm">الفصل الدراسي</Label>
                  <Select value={dlgSemester} onValueChange={setDlgSemester}>
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue placeholder="اختر" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="النصف الأول">النصف الأول</SelectItem>
                      <SelectItem value="النصف الثاني">النصف الثاني</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* Exam Type */}
                <div className="space-y-1.5">
                  <Label className="text-sm">نوع الاختبار</Label>
                  <Select value={dlgExamType} onValueChange={setDlgExamType}>
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue placeholder="اختر" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="شهري">شهري</SelectItem>
                      <SelectItem value="نصفي">نصفي</SelectItem>
                      <SelectItem value="نهائي">نهائي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Subject (optional, for finer filtering) */}
              <div className="space-y-1.5">
                <Label className="text-sm">المادة <span className="text-gray-400 text-xs">(اختياري - لتصفية البنوك)</span></Label>
                <Select value={dlgSubjectId} onValueChange={setDlgSubjectId} disabled={!dlgGrade}>
                  <SelectTrigger className="h-10 rounded-xl">
                    {dlgLoadingSubjects ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> جاري التحميل...</span>
                    ) : (
                      <SelectValue placeholder={dlgGrade ? 'اختر المادة' : 'اختر الصف أولاً'} />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {dlgSubjects.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}{s.isCore ? ' ★' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Bank */}
              <div className="space-y-1.5">
                <Label className="text-sm">بنك الأسئلة <span className="text-red-500">*</span></Label>
                <Select value={dlgBankId} onValueChange={setDlgBankId} disabled={!dlgGrade}>
                  <SelectTrigger className="h-10 rounded-xl">
                    {dlgLoadingBanks ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> جاري التحميل...</span>
                    ) : (
                      <SelectValue placeholder={dlgGrade ? `اختر بنك (${dlgFilteredBanks.length} متاح)` : 'اختر الصف أولاً'} />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {dlgFilteredBanks.map(b => (
                      <SelectItem key={b.id} value={b.id}>
                        <span className="flex items-center gap-2">
                          {b.name}
                          <span className="text-xs text-gray-400">({b._count?.questions || 0} سؤال)</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Auto-generated title */}
              <div className="space-y-1.5">
                <Label className="text-sm">عنوان الاختبار</Label>
                <Input
                  value={dlgTitle}
                  onChange={e => setDlgTitle(e.target.value)}
                  placeholder="سيتم التوليد تلقائياً"
                  className="h-10 rounded-xl"
                />
                <p className="text-[11px] text-gray-400">يتم التوليد تلقائياً — يمكنك تعديله يدوياً</p>
              </div>
            </div>

            {/* Step 2: Question counts */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
              <p className="text-xs font-medium text-gray-500">عدد الأسئلة والنماذج</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <Label>عدد النماذج</Label>
                  <Input type="number" min="1" max="10" value={form.modelsCount} onChange={e => setForm({ ...form, modelsCount: e.target.value })} disabled={assignStudents && selectedStudentIds.length > 0} className="h-9 rounded-xl" />
                </div>
                <div>
                  <Label>صح/خطأ</Label>
                  <Input type="number" min="0" value={form.tfCount} onChange={e => setForm({ ...form, tfCount: e.target.value })} className="h-9 rounded-xl" />
                </div>
                <div>
                  <Label>اختيار متعدد</Label>
                  <Input type="number" min="0" value={form.mcCount} onChange={e => setForm({ ...form, mcCount: e.target.value })} className="h-9 rounded-xl" />
                </div>
                <div>
                  <Label>مقالية</Label>
                  <Input type="number" min="0" max="10" value={form.essayCount} onChange={e => setForm({ ...form, essayCount: e.target.value })} className="h-9 rounded-xl" />
                </div>
              </div>
              {parseInt(form.essayCount) > 0 && (
                <div className="max-w-xs">
                  <Label>الدرجة القصوى لكل سؤال مقالي</Label>
                  <Input type="number" min="1" max="20" value={form.essayMaxScore} onChange={e => setForm({ ...form, essayMaxScore: e.target.value })} className="h-9 rounded-xl" />
                </div>
              )}
            </div>

            {/* AI Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-purple-200 bg-purple-50">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <Label className="text-sm cursor-pointer" onClick={() => setUseAI(!useAI)}>
                  أسئلة فريدة لكل نموذج بالذكاء الاصطناعي
                </Label>
              </div>
              <button
                type="button"
                onClick={() => setUseAI(!useAI)}
                className={`relative w-11 h-6 rounded-full transition-colors ${useAI ? 'bg-purple-600' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-0.5 ${useAI ? 'right-0.5' : 'right-[22px]'} w-5 h-5 bg-white rounded-full shadow transition-all`} />
              </button>
            </div>
            {useAI && (
              <p className="text-xs text-purple-600 bg-purple-50 rounded-lg p-2">
                سيقوم الذكاء الاصطناعي بإعادة صياغة الأسئلة لكل نموذج بحيث يحصل كل طالب على أسئلة فريدة ومختلفة، مع الحفاظ على نفس المعنى والإجابات الصحيحة.
              </p>
            )}

            {/* Student Assignment Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-200 bg-emerald-50">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <Label className="text-sm cursor-pointer" onClick={() => setAssignStudents(!assignStudents)}>
                  ربط النماذج بالطلاب
                </Label>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !assignStudents;
                  setAssignStudents(next);
                  if (!next) {
                    setSelectedStudentIds([]);
                    setForm(prev => ({ ...prev, modelsCount: '3' }));
                  }
                }}
                className={`relative w-11 h-6 rounded-full transition-colors ${assignStudents ? 'bg-emerald-600' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-0.5 ${assignStudents ? 'right-0.5' : 'right-[22px]'} w-5 h-5 bg-white rounded-full shadow transition-all`} />
              </button>
            </div>

            {assignStudents && (
              <div className="space-y-3">
                <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-700">سيتم إنشاء نموذج لكل طالب مع اسمه وباركود خاص</p>
                </div>

                {studentsLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                    <span className="mr-2 text-sm text-gray-500">جاري تحميل الطلاب...</span>
                  </div>
                ) : students.length === 0 ? (
                  <div className="text-center py-6 text-gray-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">لا يوجد طلاب مسجلين</p>
                    <p className="text-xs mt-1">أضف طلاب أولاً من صفحة الطلاب</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        تم اختيار <span className="font-bold text-emerald-600">{selectedStudentIds.length}</span> طالب
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs text-gray-500 hover:text-gray-700"
                        onClick={selectAllStudents}
                      >
                        {filteredStudents.every(s => selectedStudentIds.includes(s.id)) ? 'إلغاء الكل' : 'تحديد الكل'}
                      </Button>
                    </div>
                    <div className="relative">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        value={studentSearch}
                        onChange={e => setStudentSearch(e.target.value)}
                        placeholder="البحث بالاسم أو الرقم..."
                        className="pr-9 rounded-lg text-sm"
                      />
                    </div>
                    <ScrollArea className="h-52 rounded-lg border border-gray-200">
                      <div className="p-2 space-y-1">
                        {filteredStudents.map(student => (
                          <label
                            key={student.id}
                            className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors ${
                              selectedStudentIds.includes(student.id)
                                ? 'bg-emerald-50 border border-emerald-200'
                                : 'hover:bg-gray-50 border border-transparent'
                            }`}
                          >
                            <Checkbox
                              checked={selectedStudentIds.includes(student.id)}
                              onCheckedChange={() => toggleStudent(student.id)}
                              className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                              {student.studentId && (
                                <p className="text-xs text-gray-400">رقم الطالب: {student.studentId}</p>
                              )}
                            </div>
                          </label>
                        ))}
                        {filteredStudents.length === 0 && (
                          <div className="text-center py-4 text-gray-400">
                            <p className="text-sm">لا توجد نتائج</p>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </>
                )}
              </div>
            )}

            <Button
              onClick={handleCreate}
              disabled={creating || !dlgTitle.trim() || !dlgBankId || (assignStudents && selectedStudentIds.length === 0)}
              className="w-full bg-teal-600 hover:bg-teal-700 rounded-xl h-10 disabled:opacity-50"
            >
              {creating ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{getCreatingText()}</span>
                </span>
              ) : (
                <span>{getButtonText()}</span>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Loading */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="border-0 animate-pulse"><CardContent className="p-6 h-44" /></Card>
          ))}
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg">لا توجد اختبارات</p>
          <p className="text-sm mt-1">أنشئ اختبار جديد للبدء</p>
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>لا توجد نتائج مطابقة</p>
          <p className="text-sm mt-1">جرب البحث بكلمات أخرى</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${filterGrade}-${filterSemester}-${filterExamType}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {filteredExams.map((exam, i) => (
              <motion.div
                key={exam.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="hover:shadow-lg transition-all duration-300 border-0 bg-white group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-11 h-11 bg-teal-100 rounded-xl flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-teal-600" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusVariant(exam.status) as 'default' | 'secondary' | 'outline'} className="text-xs">{statusLabel(exam.status)}</Badge>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف الاختبار؟</AlertDialogTitle>
                              <AlertDialogDescription>سيتم حذف جميع النماذج المرتبطة.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(exam.id)} className="bg-red-600 hover:bg-red-700">حذف</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>

                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-1">{exam.title}</h3>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {exam.bank && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border bg-teal-50 text-teal-700 border-teal-200">
                          {exam.bank.subject}
                        </span>
                      )}
                      {exam.grade && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border bg-gray-50 text-gray-600 border-gray-200">
                          {exam.grade}
                        </span>
                      )}
                      {formatBadge(exam.semester, semesterColors)}
                      {formatBadge(exam.examType, examTypeColors)}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-400 mb-3 flex-wrap">
                      <span>{exam.tfCount} صح/خطأ</span>
                      <span>{exam.mcCount} اختيار متعدد</span>
                      {exam.essayCount > 0 && <span>{exam.essayCount} مقالية</span>}
                      <span>{exam._count?.models || exam.modelsCount || 0} نموذج</span>
                      {exam.linkedStudentsCount && exam.linkedStudentsCount > 0 && (
                        <Badge variant="outline" className="text-xs gap-1 text-emerald-600 border-emerald-200 bg-emerald-50">
                          <Users className="w-3 h-3" />
                          مرتبط بـ {exam.linkedStudentsCount} طالب
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      {exam.createdAt && (
                        <span className="text-[10px] text-gray-400">{formatDate(exam.createdAt)}</span>
                      )}
                      <Link href={`/dashboard/exams/${exam.id}/models`}>
                        <Button variant="outline" size="sm" className="rounded-xl gap-2 h-8 text-xs">
                          <Layers className="w-3.5 h-3.5" />
                          عرض النماذج
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
