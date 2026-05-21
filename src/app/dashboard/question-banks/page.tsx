'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Plus, Trash2, FileQuestion, ArrowLeft, Search, GraduationCap, CalendarDays, BookMarked, ClipboardList, Loader2, Filter, X } from 'lucide-react';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────
interface Bank {
  id: string;
  name: string;
  subject: string;
  grade?: string;
  semester?: string;
  examType?: string;
  subjectId?: string;
  updatedAt?: string;
  createdAt?: string;
  _count?: { questions: number; exams: number };
}

interface SchoolSubject {
  id: string;
  name: string;
  nameEn?: string;
  grades: string;
  isCore: boolean;
}

interface ClassSection {
  id: string;
  name: string;
  sectionType?: string;
  grade: string;
}

// ── Grade shortcut map for auto-naming ────────────────────────
const gradeShort: Record<string, string> = {
  'الصف السابع': 'سابع',
  'الصف الثامن': 'ثامن',
  'الأول الثانوي': 'أول ثانوي',
  'الثاني الثانوي': 'ثاني ثانوي',
};

const semesterShort: Record<string, string> = {
  'النصف الأول': 'نصف أول',
  'النصف الثاني': 'نصف ثاني',
};

// ── Cascading Filter Component ────────────────────────────────
function CascadingFilters({
  grade,
  semester,
  examType,
  subjectId,
  track,
  sections,
  subjects,
  onGradeChange,
  onSemesterChange,
  onExamTypeChange,
  onSubjectIdChange,
  onTrackChange,
  onClear,
  loadingGrades,
  loadingSubjects,
  loadingSections,
  compact,
}: {
  grade: string;
  semester: string;
  examType: string;
  subjectId: string;
  track: string;
  sections: ClassSection[];
  subjects: SchoolSubject[];
  onGradeChange: (v: string) => void;
  onSemesterChange: (v: string) => void;
  onExamTypeChange: (v: string) => void;
  onSubjectIdChange: (v: string) => void;
  onTrackChange: (v: string) => void;
  onClear: () => void;
  loadingGrades: boolean;
  loadingSubjects: boolean;
  loadingSections: boolean;
  compact?: boolean;
}) {
  const hasFilters = grade || semester || examType || subjectId;

  return (
    <div className={`rounded-2xl border border-gray-200 bg-gray-50/60 p-4 ${compact ? '' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Filter className="w-4 h-4" />
          <span>تصفية البنوك</span>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" className="h-7 text-xs text-gray-500 hover:text-red-500 gap-1" onClick={onClear}>
            <X className="w-3 h-3" />
            مسح الكل
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Grade */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-500 flex items-center gap-1">
            <GraduationCap className="w-3 h-3" />
            الصف
          </Label>
          <Select value={grade} onValueChange={onGradeChange}>
            <SelectTrigger className="h-9 text-sm rounded-xl">
              {loadingGrades ? (
                <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جاري التحميل...</span>
              ) : (
                <SelectValue placeholder="اختر الصف" />
              )}
            </SelectTrigger>
            <SelectContent>
              {['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'].map(g => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Track (for الأول الثانوي and الثاني الثانوي) */}
        {(grade === 'الأول الثانوي' || grade === 'الثاني الثانوي') && (
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500">الشعبة</Label>
            <Select value={track} onValueChange={onTrackChange}>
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

        {/* Section (display only) */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-500 flex items-center gap-1">
            <BookMarked className="w-3 h-3" />
            الفصل
          </Label>
          <Select value="" onValueChange={() => {}}>
            <SelectTrigger className="h-9 text-sm rounded-xl" disabled={!grade}>
              {loadingSections ? (
                <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /></span>
              ) : (
                <SelectValue placeholder={grade ? `${sections.length} فصل متاح` : 'اختر الصف أولاً'} />
              )}
            </SelectTrigger>
            <SelectContent>
              {sections.map(s => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}{s.sectionType ? ` (${s.sectionType})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Semester */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-500 flex items-center gap-1">
            <CalendarDays className="w-3 h-3" />
            الفصل الدراسي
          </Label>
          <Select value={semester} onValueChange={onSemesterChange}>
            <SelectTrigger className="h-9 text-sm rounded-xl">
              <SelectValue placeholder="الفصل الدراسي" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="النصف الأول">النصف الأول</SelectItem>
              <SelectItem value="النصف الثاني">النصف الثاني</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Subject */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-500 flex items-center gap-1">
            <BookOpen className="w-3 h-3" />
            المادة
          </Label>
          <Select value={subjectId} onValueChange={onSubjectIdChange}>
            <SelectTrigger className="h-9 text-sm rounded-xl" disabled={!grade}>
              {loadingSubjects ? (
                <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /></span>
              ) : (
                <SelectValue placeholder={grade ? 'اختر المادة' : 'اختر الصف أولاً'} />
              )}
            </SelectTrigger>
            <SelectContent>
              {subjects.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}{s.isCore ? ' ★' : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Exam Type */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-500 flex items-center gap-1">
            <ClipboardList className="w-3 h-3" />
            نوع الاختبار
          </Label>
          <Select value={examType} onValueChange={onExamTypeChange}>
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
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function QuestionBanksPage() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 12;

  // Filter state
  const [filterGrade, setFilterGrade] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterExamType, setFilterExamType] = useState('');
  const [filterSubjectId, setFilterSubjectId] = useState('');
  const [filterTrack, setFilterTrack] = useState('');

  // Filter options
  const [filterSubjects, setFilterSubjects] = useState<SchoolSubject[]>([]);
  const [filterSections, setFilterSections] = useState<ClassSection[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  // Dialog form state (cascading)
  const [dlgGrade, setDlgGrade] = useState('');
  const [dlgTrack, setDlgTrack] = useState('');
  const [dlgSemester, setDlgSemester] = useState('');
  const [dlgExamType, setDlgExamType] = useState('');
  const [dlgSubjectId, setDlgSubjectId] = useState('');
  const [dlgName, setDlgName] = useState('');

  const [dlgSubjects, setDlgSubjects] = useState<SchoolSubject[]>([]);
  const [dlgLoadingSubjects, setDlgLoadingSubjects] = useState(false);

  // ── Fetch banks with filters ──
  const fetchBanks = useCallback(async (grade?: string, semester?: string, examType?: string, subjectId?: string) => {
    try {
      const params = new URLSearchParams();
      if (grade) params.set('grade', grade);
      if (semester) params.set('semester', semester);
      if (examType) params.set('examType', examType);
      if (subjectId) params.set('subjectId', subjectId);
      const query = params.toString();
      const res = await fetch(`/api/question-banks${query ? '?' + query : ''}`);
      if (res.ok) {
        setBanks(await res.json());
      }
    } catch {
      toast.error('خطأ في تحميل البنوك');
    }
  }, []);

  // ── Initial load ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/question-banks');
        const data = await res.json();
        if (!cancelled) {
          setBanks(Array.isArray(data) ? data : []);
        }
      } catch {}
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Filter: fetch subjects when grade changes ──
  useEffect(() => {
    if (filterGrade) {
      setLoadingSubjects(true);
      fetch(`/api/filters?type=subjects&grade=${encodeURIComponent(filterGrade)}`)
        .then(r => r.ok ? r.json() : [])
        .then((data: SchoolSubject[]) => {
          setFilterSubjects(Array.isArray(data) ? data : []);
          if (data && !data.some(s => s.id === filterSubjectId)) {
            setFilterSubjectId('');
          }
        })
        .catch(() => setFilterSubjects([]))
        .finally(() => setLoadingSubjects(false));
    } else {
      setFilterSubjects([]);
      setFilterSubjectId('');
    }
  }, [filterGrade, filterTrack]);

  // ── Filter: fetch sections when grade changes ──
  useEffect(() => {
    if (filterGrade) {
      setLoadingSections(true);
      fetch(`/api/settings/classes?grade=${encodeURIComponent(filterGrade)}`)
        .then(r => r.ok ? r.json() : [])
        .then((data: ClassSection[]) => setFilterSections(Array.isArray(data) ? data : []))
        .catch(() => setFilterSections([]))
        .finally(() => setLoadingSections(false));
    } else {
      setFilterSections([]);
    }
  }, [filterGrade, filterTrack]);

  // ── Re-fetch banks when any filter changes ──
  useEffect(() => {
    fetchBanks(
      filterGrade || undefined,
      filterSemester || undefined,
      filterExamType || undefined,
      filterSubjectId || undefined
    );
  }, [filterGrade, filterSemester, filterExamType, filterSubjectId, fetchBanks]);

  // ── Filter clear ──
  const clearFilters = () => {
    setFilterGrade('');
    setFilterSemester('');
    setFilterExamType('');
    setFilterSubjectId('');
    setFilterTrack('');
  };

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

  // ── Auto-generate name when dialog fields change ──
  useEffect(() => {
    const subject = dlgSubjects.find(s => s.id === dlgSubjectId);
    if (subject && dlgGrade) {
      const parts = [subject.name, gradeShort[dlgGrade] || dlgGrade];
      if (dlgSemester) parts.push(semesterShort[dlgSemester] || dlgSemester);
      if (dlgExamType) parts.push(dlgExamType);
      setDlgName(parts.join(' - '));
    } else {
      setDlgName('');
    }
  }, [dlgGrade, dlgSemester, dlgExamType, dlgSubjectId, dlgSubjects]);

  // ── Search filtering ──
  const filteredBanks = useMemo(() => {
    if (!search.trim()) return banks;
    const q = search.trim().toLowerCase();
    return banks.filter(b =>
      b.name.toLowerCase().includes(q) ||
      b.subject.toLowerCase().includes(q) ||
      (b.grade && b.grade.toLowerCase().includes(q)) ||
      (b.examType && b.examType.toLowerCase().includes(q))
    );
  }, [banks, search]);

  // ─── Pagination ──────────────────────────────
  const totalPages = Math.ceil(filteredBanks.length / PAGE_SIZE);
  const paginatedBanks = filteredBanks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Reset page when search changes
  useEffect(() => setCurrentPage(1), [search]);

  // ── Create bank ──
  const handleCreate = async () => {
    const subject = dlgSubjects.find(s => s.id === dlgSubjectId);
    if (!dlgName.trim() || !subject) {
      toast.error('يرجى اختيار الصف والمادة');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/question-banks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dlgName.trim(),
          subject: subject.name,
          grade: dlgGrade || undefined,
          semester: dlgSemester || undefined,
          examType: dlgExamType || undefined,
          subjectId: dlgSubjectId || undefined,
        }),
      });
      if (res.ok) {
        toast.success('تم إنشاء بنك الأسئلة بنجاح');
        setDialogOpen(false);
        setDlgGrade('');
        setDlgTrack('');
        setDlgSemester('');
        setDlgExamType('');
        setDlgSubjectId('');
        setDlgName('');
        setDlgSubjects([]);
        fetchBanks(
          filterGrade || undefined,
          filterSemester || undefined,
          filterExamType || undefined,
          filterSubjectId || undefined
        );
      } else {
        const err = await res.json();
        toast.error(err.error || 'خطأ في الإنشاء');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    } finally {
      setCreating(false);
    }
  };

  // ── Delete bank ──
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/question-banks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف بنك الأسئلة');
        fetchBanks(
          filterGrade || undefined,
          filterSemester || undefined,
          filterExamType || undefined,
          filterSubjectId || undefined
        );
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    }
  };

  // ── Helpers ──
  const formatBadge = (text?: string | null) => {
    if (!text) return null;
    const colors: Record<string, string> = {
      'شهري': 'bg-amber-100 text-amber-700 border-amber-200',
      'نصفي': 'bg-sky-100 text-sky-700 border-sky-200',
      'نهائي': 'bg-rose-100 text-rose-700 border-rose-200',
      'النصف الأول': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'النصف الثاني': 'bg-violet-100 text-violet-700 border-violet-200',
    };
    const cls = colors[text] || 'bg-gray-100 text-gray-600 border-gray-200';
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

  const isSearching = search.trim().length > 0;
  const hasFilters = filterGrade || filterSemester || filterExamType || filterSubjectId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">بنوك الأسئلة</h1>
          <p className="text-gray-500 mt-1">إدارة بنوك الأسئلة للمواد الدراسية</p>
        </div>
      </div>

      {/* Cascading Filters */}
      <CascadingFilters
        grade={filterGrade}
        semester={filterSemester}
        examType={filterExamType}
        subjectId={filterSubjectId}
        track={filterTrack}
        sections={filterSections}
        subjects={filterSubjects}
        onGradeChange={(v) => { setFilterGrade(v); setFilterTrack(''); }}
        onSemesterChange={setFilterSemester}
        onExamTypeChange={setFilterExamType}
        onSubjectIdChange={setFilterSubjectId}
        onTrackChange={setFilterTrack}
        onClear={clearFilters}
        loadingGrades={false}
        loadingSubjects={loadingSubjects}
        loadingSections={loadingSections}
      />

      {/* Action bar: Search + Create */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو المادة..."
            className="pr-10 rounded-xl h-9"
          />
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shrink-0">
              <Plus className="w-4 h-4" />
              إنشاء بنك أسئلة
            </Button>
          </DialogTrigger>
          <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-indigo-600" />
                </div>
                إنشاء بنك أسئلة جديد
              </DialogTitle>
              <DialogDescription className="sr-only">إنشاء بنك أسئلة جديد للمواد الدراسية</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Grade */}
              <div className="space-y-1.5">
                <Label className="text-sm">الصف <span className="text-red-500">*</span></Label>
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

              {/* Semester */}
              <div className="grid grid-cols-2 gap-3">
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

              {/* Subject */}
              <div className="space-y-1.5">
                <Label className="text-sm">المادة <span className="text-red-500">*</span></Label>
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

              {/* Auto-generated name */}
              <div className="space-y-1.5">
                <Label className="text-sm">اسم البنك</Label>
                <Input
                  value={dlgName}
                  onChange={e => setDlgName(e.target.value)}
                  placeholder="سيتم التوليد تلقائياً"
                  className="h-10 rounded-xl"
                />
                <p className="text-[11px] text-gray-400">يتم التوليد تلقائياً — يمكنك تعديله يدوياً</p>
              </div>

              <Button
                onClick={handleCreate}
                disabled={creating || !dlgName.trim() || !dlgGrade || !dlgSubjectId}
                className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl h-10 disabled:opacity-50"
              >
                {creating ? (
                  <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> جاري الإنشاء...</span>
                ) : (
                  'إنشاء بنك الأسئلة'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Results info */}
      {hasFilters && !loading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Filter className="w-4 h-4" />
          <span>عرض {filteredBanks.length} بنك أسئلة</span>
          {isSearching && <span> · بحث: &quot;{search}&quot;</span>}
        </div>
      )}
      {isSearching && !hasFilters && !loading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Search className="w-4 h-4" />
          <span>عرض {filteredBanks.length} من {banks.length} بنك أسئلة</span>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="border-0 animate-pulse"><CardContent className="p-6 h-44" /></Card>
          ))}
        </div>
      ) : filteredBanks.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-10 h-10 text-gray-300" />
          </div>
          <p className="text-lg font-medium text-gray-500">
            {isSearching || hasFilters ? 'لا توجد بنوك أسئلة تطابق البحث' : 'لا توجد بنوك أسئلة'}
          </p>
          <p className="text-sm mt-1 text-gray-400">
            {isSearching || hasFilters ? 'حاول تغيير معايير التصفية' : 'أنشئ بنك أسئلة جديد للبدء'}
          </p>
        </div>
      ) : (
        <>
        <AnimatePresence mode="wait">
          <motion.div
            key={`${filterGrade}-${filterSemester}-${filterExamType}-${filterSubjectId}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {paginatedBanks.map((bank, i) => (
              <motion.div
                key={bank.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="hover:shadow-lg transition-all duration-300 border-0 bg-white group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-11 h-11 bg-indigo-100 rounded-xl flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5 text-indigo-600" />
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف بنك الأسئلة؟</AlertDialogTitle>
                            <AlertDialogDescription>
                              سيتم حذف جميع الأسئلة والاختبارات المرتبطة بهذا البنك. هذا الإجراء لا يمكن التراجع عنه.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>إلغاء</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(bank.id)} className="bg-red-600 hover:bg-red-700">حذف</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>

                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-1">{bank.name}</h3>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border bg-indigo-50 text-indigo-700 border-indigo-200">
                        {bank.subject}
                      </span>
                      {bank.grade && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border bg-gray-50 text-gray-600 border-gray-200">
                          {bank.grade}
                        </span>
                      )}
                      {formatBadge(bank.semester)}
                      {formatBadge(bank.examType)}
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="flex gap-4 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <FileQuestion className="w-3.5 h-3.5" />
                          <span className="font-medium text-gray-600">{bank._count?.questions || 0}</span>
                          سؤال
                        </span>
                        <span className="flex items-center gap-1">
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span className="font-medium text-gray-600">{bank._count?.exams || 0}</span>
                          اختبار
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {bank.updatedAt && (
                          <span className="text-[10px] text-gray-400 hidden sm:inline">{formatDate(bank.updatedAt)}</span>
                        )}
                        <Link href={`/dashboard/question-banks/${bank.id}`}>
                          <Button variant="ghost" size="sm" className="text-indigo-600 text-xs hover:bg-indigo-50 rounded-lg">
                            عرض <ArrowLeft className="w-3 h-3 mr-1" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              عرض {((currentPage - 1) * PAGE_SIZE) + 1} - {Math.min(currentPage * PAGE_SIZE, filteredBanks.length)} من {filteredBanks.length} بنك أسئلة
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="rounded-lg">
                السابق
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let page: number;
                if (totalPages <= 5) {
                  page = i + 1;
                } else if (currentPage <= 3) {
                  page = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i;
                } else {
                  page = currentPage - 2 + i;
                }
                return (
                  <Button key={page} variant={currentPage === page ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(page)} className="w-8 h-8 p-0 rounded-lg">
                    {page}
                  </Button>
                );
              })}
              <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="rounded-lg">
                التالي
              </Button>
            </div>
          </div>
        )}
        </>
      )}
    </div>
  );
}
