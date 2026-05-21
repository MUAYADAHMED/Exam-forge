'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BookOpen, Plus, Trash2, Pencil, Search, BarChart3, TrendingUp, Award, FileText, Users,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SEMESTERS = ['النصف الأول', 'النصف الثاني'];
const EXAM_TYPES = ['شهري', 'نصفي', 'نهائي', 'واجب', 'نشاط'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface StudentGrade {
  id: string;
  studentId: string | null;
  studentName: string | null;
  grade: string | null;
  section: string | null;
  subject: string | null;
  semester: string | null;
  examType: string | null;
  score: number;
  maxScore: number;
  percentage: number | null;
  gradeLabel: string | null;
  notes: string | null;
  createdAt: string;
}

interface StudentInfo {
  id: string;
  name: string;
  grade: string | null;
}

const gradeLabelColor: Record<string, string> = {
  'ممتاز': 'bg-green-100 text-green-700 border-green-200',
  'جيد جداً': 'bg-blue-100 text-blue-700 border-blue-200',
  'جيد': 'bg-amber-100 text-amber-700 border-amber-200',
  'مقبول': 'bg-orange-100 text-orange-700 border-orange-200',
  'راسب': 'bg-red-100 text-red-700 border-red-200',
};

function getGradeLabel(percentage: number): string {
  if (percentage >= 90) return 'ممتاز';
  if (percentage >= 80) return 'جيد جداً';
  if (percentage >= 70) return 'جيد';
  if (percentage >= 60) return 'مقبول';
  return 'راسب';
}

export default function GradeBookPage() {
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedExamType, setSelectedExamType] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<StudentGrade | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const [form, setForm] = useState({
    studentName: '',
    grade: '',
    section: '',
    subject: '',
    semester: '',
    examType: '',
    score: '',
    maxScore: '100',
    notes: '',
  });

  const resetForm = () => {
    setForm({
      studentName: '', grade: '', section: '', subject: '',
      semester: '', examType: '', score: '', maxScore: '100', notes: '',
    });
  };

  const fetchGrades = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedGrade) params.set('grade', selectedGrade);
    if (selectedSubject) params.set('subject', selectedSubject);
    if (selectedSemester) params.set('semester', selectedSemester);
    try {
      const res = await fetch(`/api/grade-book?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const data = Array.isArray(json) ? json : (json.data || []);
        setGrades(data);
      } else {
        toast.error('فشل في تحميل الدرجات');
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الدرجات');
    }
  }, [selectedGrade, selectedSubject, selectedSemester]);

  const fetchStudents = useCallback(async () => {
    try {
      const res = await fetch('/api/students');
      if (res.ok) {
        const json = await res.json();
        const data = Array.isArray(json) ? json : (json.data || []);
        setStudents(data);
      }
    } catch {
      // silent
    }
  }, []);

  const fetchSubjects = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedGrade) params.set('grade', selectedGrade);
      const res = await fetch(`/api/subjects?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const names = [...new Set(data.map((s: { name: string }) => s.name))] as string[];
        setSubjects(names);
      }
    } catch {
      // silent
    }
  }, [selectedGrade]);

  useEffect(() => {
    Promise.all([fetchGrades(), fetchStudents(), fetchSubjects()]).then(() => setLoading(false));
  }, [fetchGrades, fetchStudents, fetchSubjects]);

  const filtered = useMemo(() => {
    let result = grades;
    if (selectedExamType) {
      result = result.filter((g) => g.examType === selectedExamType);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((g) =>
        (g.studentName && g.studentName.toLowerCase().includes(q)) ||
        (g.subject && g.subject.toLowerCase().includes(q))
      );
    }
    return result;
  }, [grades, searchQuery, selectedExamType]);

  const classStats = useMemo(() => {
    if (filtered.length === 0) return null;
    const percentages = filtered.map((g) => g.percentage || 0);
    const avg = percentages.reduce((a, b) => a + b, 0) / percentages.length;
    const highest = Math.max(...percentages);
    const passRate = (percentages.filter((p) => p >= 50).length / percentages.length) * 100;
    return {
      average: Math.round(avg * 10) / 10,
      highest: Math.round(highest * 10) / 10,
      passRate: Math.round(passRate * 10) / 10,
      count: filtered.length,
    };
  }, [filtered]);

  const handleSave = async (isEdit: boolean) => {
    const score = parseFloat(form.score);
    const maxScore = parseFloat(form.maxScore);
    if (!form.studentName.trim() || !form.subject.trim() || isNaN(score) || isNaN(maxScore) || maxScore <= 0) {
      return toast.error('البيانات المطلوبة غير مكتملة');
    }
    setSaving(true);
    try {
      const body = {
        studentName: form.studentName.trim(),
        grade: form.grade || null,
        section: form.section || null,
        subject: form.subject.trim(),
        semester: form.semester || null,
        examType: form.examType || null,
        score,
        maxScore,
        notes: form.notes.trim() || null,
      };

      let res: Response;
      if (isEdit && editingGrade) {
        res = await fetch('/api/grade-book', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingGrade.id, ...body }),
        });
      } else {
        res = await fetch('/api/grade-book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل الدرجة بنجاح' : 'تمت إضافة الدرجة بنجاح');
        setAddOpen(false);
        setEditOpen(false);
        setEditingGrade(null);
        resetForm();
        fetchGrades();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في حفظ الدرجة');
      }
    } catch {
      toast.error('حدث خطأ أثناء حفظ الدرجة');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/grade-book?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الدرجة');
        fetchGrades();
      } else {
        toast.error('فشل في حذف الدرجة');
      }
    } catch {
      toast.error('حدث خطأ أثناء حذف الدرجة');
    }
  };

  const openEdit = (g: StudentGrade) => {
    setEditingGrade(g);
    setForm({
      studentName: g.studentName || '',
      grade: g.grade || '',
      section: g.section || '',
      subject: g.subject || '',
      semester: g.semester || '',
      examType: g.examType || '',
      score: String(g.score),
      maxScore: String(g.maxScore),
      notes: g.notes || '',
    });
    setEditOpen(true);
  };

  const statsCards = [
    {
      label: 'عدد الطلاب',
      value: classStats ? String(classStats.count) : '0',
      icon: Users,
      gradient: 'from-indigo-500 to-indigo-600',
      lightColor: 'text-indigo-100',
    },
    {
      label: 'المعدل',
      value: classStats ? `${classStats.average}%` : '0%',
      icon: BarChart3,
      gradient: 'from-violet-500 to-violet-600',
      lightColor: 'text-violet-100',
    },
    {
      label: 'أعلى درجة',
      value: classStats ? `${classStats.highest}%` : '0%',
      icon: TrendingUp,
      gradient: 'from-green-500 to-green-600',
      lightColor: 'text-green-100',
    },
    {
      label: 'نسبة النجاح',
      value: classStats ? `${classStats.passRate}%` : '0%',
      icon: Award,
      gradient: 'from-amber-500 to-amber-600',
      lightColor: 'text-amber-100',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        variants={itemVariants}
        initial="hidden"
        animate="show"
      >
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-indigo-600" />
            سجل الدرجات
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة وتتبع درجات الطلاب وتقارير الأداء</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="rounded-xl gap-2"
            onClick={() => setReportOpen(true)}
            disabled={filtered.length === 0}
          >
            <FileText className="w-4 h-4" />
            كشف الدرجات
          </Button>
          <Button
            onClick={() => setAddOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
          >
            <Plus className="w-4 h-4" />
            إضافة درجة
          </Button>
          <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
            <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>إضافة درجة جديدة</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>اسم الطالب *</Label>
                  <Select value={form.studentName} onValueChange={(v) => setForm((p) => ({ ...p, studentName: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر الطالب" /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      {students
                        .filter((s) => !selectedGrade || s.grade === selectedGrade)
                        .map((s) => (
                          <SelectItem key={s.id} value={s.name}>
                            {s.name} {s.grade ? `(${s.grade})` : ''}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>المادة *</Label>
                    <Select value={form.subject} onValueChange={(v) => setForm((p) => ({ ...p, subject: v }))}>
                      <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر المادة" /></SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>نوع الاختبار</Label>
                    <Select value={form.examType} onValueChange={(v) => setForm((p) => ({ ...p, examType: v }))}>
                      <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                      <SelectContent>
                        {EXAM_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>الصف</Label>
                    <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                      <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="الصف" /></SelectTrigger>
                      <SelectContent>
                        {GRADES.map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>الفصل</Label>
                    <Select value={form.semester} onValueChange={(v) => setForm((p) => ({ ...p, semester: v }))}>
                      <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="الفصل" /></SelectTrigger>
                      <SelectContent>
                        {SEMESTERS.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>الشعبة</Label>
                    <Input
                      value={form.section}
                      onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                      placeholder="أ"
                      className="mt-1 rounded-xl"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>الدرجة *</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={form.score}
                      onChange={(e) => setForm((p) => ({ ...p, score: e.target.value }))}
                      className="mt-1 rounded-xl"
                    />
                  </div>
                  <div>
                    <Label>من (الأقصى) *</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={form.maxScore}
                      onChange={(e) => setForm((p) => ({ ...p, maxScore: e.target.value }))}
                      className="mt-1 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <Label>ملاحظات</Label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    rows={2}
                    className="mt-1 rounded-xl"
                  />
                </div>
                <Button
                  onClick={() => handleSave(false)}
                  disabled={saving}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  {saving ? 'جارٍ الحفظ...' : 'إضافة الدرجة'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingGrade(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>تعديل الدرجة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>اسم الطالب</Label>
              <Input
                value={form.studentName}
                onChange={(e) => setForm((p) => ({ ...p, studentName: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>المادة</Label>
                <Select value={form.subject} onValueChange={(v) => setForm((p) => ({ ...p, subject: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>نوع الاختبار</Label>
                <Select value={form.examType} onValueChange={(v) => setForm((p) => ({ ...p, examType: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                  <SelectContent>
                    {EXAM_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>الدرجة</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.score}
                  onChange={(e) => setForm((p) => ({ ...p, score: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label>من (الأقصى)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.maxScore}
                  onChange={(e) => setForm((p) => ({ ...p, maxScore: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label>ملاحظات</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                rows={2}
                className="mt-1 rounded-xl"
              />
            </div>
            <Button
              onClick={() => handleSave(true)}
              disabled={saving}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Card Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              كشف الدرجات
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Report Header */}
            <div className="text-center border-b border-gray-200 pb-4">
              <h2 className="text-xl font-bold text-indigo-700">كشف درجات الطلاب</h2>
              <div className="flex flex-wrap justify-center gap-3 mt-2 text-sm text-gray-600">
                {selectedGrade && <Badge variant="outline">{selectedGrade}</Badge>}
                {selectedSubject && <Badge variant="outline">{selectedSubject}</Badge>}
                {selectedSemester && <Badge variant="outline">{selectedSemester}</Badge>}
                {selectedExamType && <Badge variant="outline">{selectedExamType}</Badge>}
              </div>
            </div>

            {/* Class Summary */}
            {classStats && (
              <div className="grid grid-cols-4 gap-3">
                <div className="text-center p-2 bg-indigo-50 rounded-lg">
                  <p className="text-xs text-gray-500">المعدل</p>
                  <p className="font-bold text-indigo-700">{classStats.average}%</p>
                </div>
                <div className="text-center p-2 bg-green-50 rounded-lg">
                  <p className="text-xs text-gray-500">الأعلى</p>
                  <p className="font-bold text-green-700">{classStats.highest}%</p>
                </div>
                <div className="text-center p-2 bg-amber-50 rounded-lg">
                  <p className="text-xs text-gray-500">نسبة النجاح</p>
                  <p className="font-bold text-amber-700">{classStats.passRate}%</p>
                </div>
                <div className="text-center p-2 bg-violet-50 rounded-lg">
                  <p className="text-xs text-gray-500">عدد الطلاب</p>
                  <p className="font-bold text-violet-700">{classStats.count}</p>
                </div>
              </div>
            )}

            {/* Report Table */}
            <div className="border rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-indigo-600 text-white">
                    <th className="p-2 text-center">#</th>
                    <th className="p-2 text-right">الطالب</th>
                    <th className="p-2 text-center">الدرجة</th>
                    <th className="p-2 text-center">النسبة</th>
                    <th className="p-2 text-center">التقدير</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((g, idx) => (
                    <tr key={g.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="p-2 text-center text-gray-500">{idx + 1}</td>
                      <td className="p-2 font-medium">{g.studentName || '-'}</td>
                      <td className="p-2 text-center font-bold">{g.score}/{g.maxScore}</td>
                      <td className="p-2 text-center">
                        <span className={`font-semibold ${(g.percentage ?? 0) >= 50 ? 'text-green-600' : 'text-red-600'}`}>
                          {g.percentage ?? 0}%
                        </span>
                      </td>
                      <td className="p-2 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${gradeLabelColor[g.gradeLabel || ''] || 'bg-gray-100 text-gray-500'}`}>
                          {g.gradeLabel || '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Grade Distribution */}
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              {Object.entries(gradeLabelColor).map(([label, colorClass]) => {
                const count = filtered.filter((g) => g.gradeLabel === label).length;
                if (count === 0) return null;
                return (
                  <div key={label} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${colorClass}`}>
                    {label}: {count} طالب
                  </div>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {statsCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} variants={itemVariants}>
              <Card className={`border-0 bg-gradient-to-br ${card.gradient} text-white shadow-md rounded-xl`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className={`${card.lightColor} text-xs`}>{card.label}</p>
                      <p className="text-2xl font-bold">{card.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} initial="hidden" animate="show">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم أو المادة..."
              className="pr-9 rounded-xl"
            />
          </div>
          <Select value={selectedGrade} onValueChange={(v) => setSelectedGrade(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الصف" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الصفوف</SelectItem>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedSubject} onValueChange={(v) => setSelectedSubject(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="المادة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع المواد</SelectItem>
              {subjects.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedSemester} onValueChange={(v) => setSelectedSemester(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-36 rounded-xl"><SelectValue placeholder="الفصل" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الفصول</SelectItem>
              {SEMESTERS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedExamType} onValueChange={(v) => setSelectedExamType(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-36 rounded-xl"><SelectValue placeholder="نوع الاختبار" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              {EXAM_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Grades Table */}
      <motion.div variants={containerVariants} initial="hidden" animate="show">
        <Card className="border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10">
                  <TableRow className="bg-indigo-50/80 hover:bg-indigo-50/80">
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>اسم الطالب</TableHead>
                    <TableHead className="hidden md:table-cell">المادة</TableHead>
                    <TableHead className="hidden lg:table-cell">النوع</TableHead>
                    <TableHead className="hidden lg:table-cell">الفصل</TableHead>
                    <TableHead className="text-center">الدرجة</TableHead>
                    <TableHead className="text-center">النسبة</TableHead>
                    <TableHead className="text-center">التقدير</TableHead>
                    <TableHead className="text-center">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12 text-gray-400">
                        <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>لا توجد درجات مسجلة</p>
                        <p className="text-xs mt-1">اختر فلتر أو أضف درجات جديدة</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((g, idx) => {
                      const pct = g.percentage ?? 0;
                      const autoLabel = getGradeLabel(pct);
                      const displayLabel = g.gradeLabel || autoLabel;
                      return (
                        <motion.tr
                          key={g.id}
                          variants={itemVariants}
                          className="group hover:bg-gray-50/50 border-b transition-colors"
                        >
                          <TableCell className="text-center text-gray-500">{idx + 1}</TableCell>
                          <TableCell className="font-medium">{g.studentName || '-'}</TableCell>
                          <TableCell className="hidden md:table-cell">{g.subject || '-'}</TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {g.examType && (
                              <Badge variant="outline" className="text-xs rounded-lg">{g.examType}</Badge>
                            )}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-gray-500 text-sm">{g.semester || '-'}</TableCell>
                          <TableCell className="text-center">
                            <span className="font-bold">{g.score}</span>
                            <span className="text-gray-400">/{g.maxScore}</span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`text-sm font-semibold ${pct >= 50 ? 'text-green-600' : 'text-red-600'}`}>
                              {pct}%
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className={`text-[10px] px-2 py-0.5 rounded-md border ${gradeLabelColor[displayLabel] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                              {displayLabel}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 w-8 h-8"
                                onClick={() => openEdit(g)}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-600 hover:bg-red-50 w-8 h-8"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent dir="rtl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>حذف الدرجة؟</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      سيتم حذف درجة {g.studentName} في مادة {g.subject} نهائياً.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(g.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      حذف
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </motion.tr>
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
