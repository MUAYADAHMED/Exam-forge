'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import {
  UserCog, Plus, Trash2, Pencil, Search, Users, BookOpen, Phone, Mail, CheckCircle,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface Teacher {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  subjectIds: string | null;
  grades: string | null;
  sectionIds: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);
  const [subjects, setSubjects] = useState<string[]>([]);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    selectedSubjects: [] as string[],
    selectedGrades: [] as string[],
    isActive: true,
  });

  const resetForm = () => {
    setForm({ name: '', phone: '', email: '', selectedSubjects: [], selectedGrades: [], isActive: true });
  };

  const fetchTeachers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterGrade) params.set('grade', filterGrade);
      const res = await fetch(`/api/teachers?${params.toString()}`);
      if (res.ok) setTeachers(await res.json());
    } catch {
      toast.error('حدث خطأ أثناء تحميل المعلمين');
    }
  }, [filterGrade]);

  const fetchSubjects = useCallback(async () => {
    try {
      const res = await fetch('/api/subjects');
      if (res.ok) {
        const data: { name: string }[] = await res.json();
        const names = [...new Set(data.map((s) => s.name))];
        setSubjects(names);
      }
    } catch {
      // silent fail
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchTeachers(), fetchSubjects()]).then(() => setLoading(false));
  }, [fetchTeachers, fetchSubjects]);

  const filtered = teachers.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return t.name.toLowerCase().includes(q) || (t.phone && t.phone.includes(q)) || (t.email && t.email.toLowerCase().includes(q));
  });

  const activeTeachers = teachers.filter((t) => t.isActive);
  const totalSubjects = new Set(teachers.flatMap((t) => {
    try { return t.subjectIds ? JSON.parse(t.subjectIds) : []; } catch { return []; }
  })).size;

  const handleSave = async (isEdit: boolean) => {
    if (!form.name.trim()) return toast.error('اسم المعلم مطلوب');
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        subjectIds: form.selectedSubjects,
        grades: form.selectedGrades,
        isActive: form.isActive,
      };

      let res: Response;
      if (isEdit && editingTeacher) {
        res = await fetch('/api/teachers', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingTeacher.id, ...body }),
        });
      } else {
        res = await fetch('/api/teachers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل بيانات المعلم' : 'تمت إضافة المعلم');
        setAddOpen(false);
        setEditOpen(false);
        setEditingTeacher(null);
        resetForm();
        fetchTeachers();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في حفظ البيانات');
      }
    } catch {
      toast.error('حدث خطأ أثناء حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/teachers?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المعلم');
        fetchTeachers();
      } else toast.error('فشل في حذف المعلم');
    } catch {
      toast.error('حدث خطأ أثناء حذف المعلم');
    }
  };

  const openEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setForm({
      name: teacher.name,
      phone: teacher.phone || '',
      email: teacher.email || '',
      selectedSubjects: (() => { try { return teacher.subjectIds ? JSON.parse(teacher.subjectIds) : []; } catch { return []; } })(),
      selectedGrades: (() => { try { return teacher.grades ? JSON.parse(teacher.grades) : []; } catch { return []; } })(),
      isActive: teacher.isActive,
    });
    setEditOpen(true);
  };

  const toggleFormSubject = (subject: string) => {
    setForm((prev) => ({
      ...prev,
      selectedSubjects: prev.selectedSubjects.includes(subject)
        ? prev.selectedSubjects.filter((s) => s !== subject)
        : [...prev.selectedSubjects, subject],
    }));
  };

  const toggleFormGrade = (grade: string) => {
    setForm((prev) => ({
      ...prev,
      selectedGrades: prev.selectedGrades.includes(grade)
        ? prev.selectedGrades.filter((g) => g !== grade)
        : [...prev.selectedGrades, grade],
    }));
  };

  const gradeTabs = ['الكل', ...GRADES];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <UserCog className="w-7 h-7 text-indigo-600" />
            إدارة المعلمين
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة وتنظيم بيانات المعلمين والمواد التي يدرسونها</p>
        </div>
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shadow-md shadow-indigo-200">
              <Plus className="w-4 h-4" />
              إضافة معلم
            </Button>
          </DialogTrigger>
          <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>إضافة معلم جديد</DialogTitle>
              <DialogDescription className="sr-only">إضافة معلم جديد إلى النظام</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>اسم المعلم *</Label>
                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="أدخل اسم المعلم" className="mt-1 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>رقم الهاتف</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="رقم الهاتف" className="pr-9 rounded-xl" />
                  </div>
                </div>
                <div>
                  <Label>البريد الإلكتروني</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="البريد الإلكتروني" className="pr-9 rounded-xl" />
                  </div>
                </div>
              </div>
              <div>
                <Label className="mb-2 block">الصفوف الدراسية</Label>
                <div className="flex flex-wrap gap-3">
                  {GRADES.map((g) => (
                    <div key={g} className="flex items-center gap-1.5">
                      <Checkbox
                        checked={form.selectedGrades.includes(g)}
                        onCheckedChange={() => toggleFormGrade(g)}
                      />
                      <span className="text-sm text-gray-700">{g}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-2 block">المواد الدراسية</Label>
                {subjects.length === 0 ? (
                  <p className="text-sm text-gray-400">لا توجد مواد مسجلة. أضف مواد من صفحة المواد أولاً.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((s) => (
                      <Badge
                        key={s}
                        variant={form.selectedSubjects.includes(s) ? 'default' : 'outline'}
                        className={`cursor-pointer text-xs transition-colors ${form.selectedSubjects.includes(s) ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'hover:bg-indigo-50 hover:text-indigo-700'}`}
                        onClick={() => toggleFormSubject(s)}
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between rounded-xl border p-3">
                <Label htmlFor="isActive-add" className="text-sm text-gray-700">الحالة: نشط</Label>
                <Switch id="isActive-add" checked={form.isActive} onCheckedChange={(checked) => setForm((p) => ({ ...p, isActive: checked }))} />
              </div>
              <Button onClick={() => handleSave(false)} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
                {saving ? 'جارٍ الحفظ...' : 'إضافة المعلم'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingTeacher(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل بيانات المعلم</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات المعلم المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>اسم المعلم *</Label>
              <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>رقم الهاتف</Label>
                <div className="relative mt-1">
                  <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="pr-9 rounded-xl" />
                </div>
              </div>
              <div>
                <Label>البريد الإلكتروني</Label>
                <div className="relative mt-1">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="pr-9 rounded-xl" />
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-2 block">الصفوف الدراسية</Label>
              <div className="flex flex-wrap gap-3">
                {GRADES.map((g) => (
                  <div key={g} className="flex items-center gap-1.5">
                    <Checkbox
                      checked={form.selectedGrades.includes(g)}
                      onCheckedChange={() => toggleFormGrade(g)}
                    />
                    <span className="text-sm text-gray-700">{g}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label className="mb-2 block">المواد الدراسية</Label>
              {subjects.length === 0 ? (
                <p className="text-sm text-gray-400">لا توجد مواد مسجلة.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => (
                    <Badge
                      key={s}
                      variant={form.selectedSubjects.includes(s) ? 'default' : 'outline'}
                      className={`cursor-pointer text-xs transition-colors ${form.selectedSubjects.includes(s) ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'hover:bg-indigo-50 hover:text-indigo-700'}`}
                      onClick={() => toggleFormSubject(s)}
                    >
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <Label htmlFor="isActive-edit" className="text-sm text-gray-700">الحالة: نشط</Label>
              <Switch id="isActive-edit" checked={form.isActive} onCheckedChange={(checked) => setForm((p) => ({ ...p, isActive: checked }))} />
            </div>
            <Button onClick={() => handleSave(true)} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg shadow-indigo-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Users className="w-5 h-5" /></div>
              <div>
                <p className="text-indigo-100 text-xs">إجمالي المعلمين</p>
                <p className="text-2xl font-bold">{teachers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><CheckCircle className="w-5 h-5" /></div>
              <div>
                <p className="text-emerald-100 text-xs">المعلمون النشطون</p>
                <p className="text-2xl font-bold">{activeTeachers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><BookOpen className="w-5 h-5" /></div>
              <div>
                <p className="text-amber-100 text-xs">المواد المغطاة</p>
                <p className="text-2xl font-bold">{totalSubjects}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Grade Filter Tabs + Search */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="flex gap-2 flex-wrap">
          {gradeTabs.map((tab) => {
            const isActive = (tab === 'الكل' && filterGrade === '') || filterGrade === tab;
            return (
              <button
                key={tab}
                onClick={() => setFilterGrade(tab === 'الكل' ? '' : tab)}
                className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'bg-white text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 border border-gray-200'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
        <div className="relative max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بالاسم أو الهاتف..."
            className="pr-9 rounded-xl"
          />
        </div>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <Card className="border-0 rounded-xl bg-white shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/80 hover:bg-gray-50/80">
                    <TableHead className="font-semibold">الاسم</TableHead>
                    <TableHead className="hidden sm:table-cell font-semibold">الهاتف</TableHead>
                    <TableHead className="hidden md:table-cell font-semibold">الصفوف</TableHead>
                    <TableHead className="hidden lg:table-cell font-semibold">المواد</TableHead>
                    <TableHead className="text-center font-semibold">الحالة</TableHead>
                    <TableHead className="text-center font-semibold">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-16">
                        <div className="flex flex-col items-center gap-3">
                          <div className="p-4 bg-gray-100 rounded-2xl">
                            <Users className="w-10 h-10 text-gray-300" />
                          </div>
                          <div className="text-center">
                            <p className="text-gray-500 font-medium">لا يوجد معلمون</p>
                            <p className="text-gray-400 text-sm mt-1">أضف معلماً جديداً للبدء</p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((teacher) => (
                      <TableRow key={teacher.id} className="group hover:bg-indigo-50/30 transition-colors">
                        <TableCell className="font-medium text-gray-900">{teacher.name}</TableCell>
                        <TableCell className="hidden sm:table-cell text-gray-500">{teacher.phone || '—'}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {(() => {
                              try {
                                return (teacher.grades ? JSON.parse(teacher.grades) : []).map((g: string) => (
                                  <Badge key={g} variant="outline" className="text-[10px] font-medium">{g}</Badge>
                                ));
                              } catch { return null; }
                            })()}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {(() => {
                              try {
                                return (teacher.subjectIds ? JSON.parse(teacher.subjectIds) : []).map((s: string) => (
                                  <Badge key={s} className="text-[10px] bg-indigo-50 text-indigo-700 border-0">{s}</Badge>
                                ));
                              } catch { return null; }
                            })()}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className={`text-[10px] border-0 ${teacher.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                            {teacher.isActive ? 'نشط' : 'غير نشط'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                              onClick={() => openEdit(teacher)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent dir="rtl">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>حذف المعلم؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    سيتم حذف &quot;{teacher.name}&quot; نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(teacher.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
