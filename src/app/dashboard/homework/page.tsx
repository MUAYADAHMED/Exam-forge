'use client';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ClipboardList, Plus, Trash2, Pencil, Search,
  ChevronRight, ChevronLeft, Calendar, Lock, Unlock, CheckCircle,
  Paperclip, X, Upload, File, Users,
} from 'lucide-react';
import { toast } from 'sonner';

const SUBJECTS = ['الرياضيات', 'العلوم', 'اللغة العربية', 'اللغة الإنجليزية', 'التربية الإسلامية', 'الاجتماعيات', 'الحاسب الآلي', 'الفيزياء', 'الكيمياء', 'الأحياء'];
const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SECTIONS = ['أ', 'ب', 'ج', 'علمي', 'أدبي'];
const STATUS_OPTIONS = [
  { value: 'active', label: 'نشط', color: 'bg-emerald-100 text-emerald-700', icon: Unlock },
  { value: 'closed', label: 'مغلق', color: 'bg-gray-100 text-gray-700', icon: Lock },
  { value: 'graded', label: 'تم التقييم', color: 'bg-sky-100 text-sky-700', icon: CheckCircle },
];
const PAGE_SIZE = 20;

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface Homework {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  grade: string | null;
  section: string | null;
  dueDate: string | null;
  status: string;
  maxScore: number;
  attachments: string | null;
  notes: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  submissionCount: number;
}

function getStatusConfig(status: string) {
  return STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('ar-SA', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function isOverdue(dueDate: string | null) {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date(new Date().toISOString().split('T')[0]);
}

export default function HomeworkPage() {
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingHomework, setEditingHomework] = useState<Homework | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    grade: '',
    section: '',
    dueDate: '',
    maxScore: '100',
    notes: '',
  });

  const resetForm = () => {
    setForm({ title: '', description: '', subject: '', grade: '', section: '', dueDate: '', maxScore: '100', notes: '' });
    setAttachmentFiles([]);
  };

  const fetchHomeworks = useCallback(async () => {
    const params = new URLSearchParams();
    params.set('take', String(PAGE_SIZE));
    params.set('skip', String((page - 1) * PAGE_SIZE));
    if (filterStatus) params.set('status', filterStatus);
    if (filterGrade) params.set('grade', filterGrade);
    try {
      const res = await fetch(`/api/homework?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setHomeworks(json.data || []);
        setTotal(json.total || 0);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الواجبات');
    }
  }, [page, filterStatus, filterGrade]);

  useEffect(() => {
    fetchHomeworks().then(() => setLoading(false));
  }, [fetchHomeworks]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filtered = useMemo(() => {
    if (!searchQuery) return homeworks;
    const q = searchQuery.toLowerCase();
    return homeworks.filter((h) =>
      h.title.toLowerCase().includes(q) ||
      (h.description && h.description.toLowerCase().includes(q)) ||
      (h.subject && h.subject.toLowerCase().includes(q))
    );
  }, [homeworks, searchQuery]);

  const handleSave = async (isEdit: boolean) => {
    if (!form.title.trim()) return toast.error('عنوان الواجب مطلوب');
    const maxScore = parseFloat(form.maxScore);
    if (isNaN(maxScore) || maxScore <= 0) return toast.error('الدرجة العظمى غير صالحة');
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        subject: form.subject || null,
        grade: form.grade || null,
        section: form.section || null,
        dueDate: form.dueDate || null,
        maxScore,
        attachments: attachmentFiles.length > 0 ? JSON.stringify(attachmentFiles) : null,
        notes: form.notes.trim() || null,
        ...(isEdit && editingHomework ? { id: editingHomework.id } : {}),
      };

      let res: Response;
      if (isEdit && editingHomework) {
        res = await fetch(`/api/homework/${editingHomework.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/homework', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل الواجب بنجاح' : 'تم إنشاء الواجب بنجاح');
        setAddOpen(false);
        setEditOpen(false);
        setEditingHomework(null);
        resetForm();
        fetchHomeworks();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في الحفظ');
      }
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/homework/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الواجب');
        fetchHomeworks();
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const handleChangeStatus = async (homework: Homework, newStatus: string) => {
    try {
      const res = await fetch(`/api/homework/${homework.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const statusLabel = STATUS_OPTIONS.find((s) => s.value === newStatus)?.label || newStatus;
        toast.success(`تم تغيير حالة الواجب إلى: ${statusLabel}`);
        fetchHomeworks();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في تغيير الحالة');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEdit = (h: Homework) => {
    setEditingHomework(h);
    setForm({
      title: h.title,
      description: h.description || '',
      subject: h.subject || '',
      grade: h.grade || '',
      section: h.section || '',
      dueDate: h.dueDate || '',
      maxScore: String(h.maxScore),
      notes: h.notes || '',
    });
    try {
      setAttachmentFiles(h.attachments ? JSON.parse(h.attachments) : []);
    } catch {
      setAttachmentFiles([]);
    }
    setEditOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      const fakeUrl = `/uploads/homework/${Date.now()}_${file.name}`;
      setAttachmentFiles((prev) => [...prev, fakeUrl]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getAttachmentName = (url: string) => {
    try {
      return url.split('/').pop()?.split('_').slice(1).join('_') || url;
    } catch {
      return url;
    }
  };

  const stats = useMemo(() => {
    const active = homeworks.filter((h) => h.status === 'active').length;
    const closed = homeworks.filter((h) => h.status === 'closed').length;
    const graded = homeworks.filter((h) => h.status === 'graded').length;
    const overdue = homeworks.filter((h) => h.status === 'active' && isOverdue(h.dueDate)).length;
    return { active, closed, graded, overdue };
  }, [homeworks]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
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
            <ClipboardList className="w-7 h-7 text-teal-600" />
            الواجبات المنزلية
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إنشاء وإدارة الواجبات المنزلية للطلاب</p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-teal-600 hover:bg-teal-700 rounded-xl gap-2"
        >
          <Plus className="w-4 h-4" />
          إنشاء واجب جديد
        </Button>
      </motion.div>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>إنشاء واجب جديد</DialogTitle>
            <DialogDescription className="sr-only">إنشاء واجب منزلي جديد للطلاب</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>عنوان الواجب *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="أدخل عنوان الواجب"
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label>وصف الواجب</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                placeholder="وصف تفصيلي للواجب..."
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>المادة</Label>
                <Select value={form.subject} onValueChange={(v) => setForm((p) => ({ ...p, subject: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر المادة" /></SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الصف</Label>
                <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر الصف" /></SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>الشعبة</Label>
                <Select value={form.section} onValueChange={(v) => setForm((p) => ({ ...p, section: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent>
                    {SECTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>تاريخ التسليم</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label>الدرجة العظمى</Label>
                <Input
                  type="number"
                  value={form.maxScore}
                  onChange={(e) => setForm((p) => ({ ...p, maxScore: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            {/* File Attachments */}
            <div>
              <Label>المرفقات</Label>
              <div className="mt-1 flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl gap-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  رفع ملف
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  onChange={handleFileUpload}
                />
              </div>
              {attachmentFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {attachmentFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="text-sm text-gray-600 truncate flex-1">{getAttachmentName(file)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 text-gray-400 hover:text-red-500 shrink-0"
                        onClick={() => removeAttachment(idx)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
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
              className="w-full bg-teal-600 hover:bg-teal-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : 'إنشاء الواجب'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingHomework(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل الواجب</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات الواجب المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>عنوان الواجب *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label>وصف الواجب</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>المادة</Label>
                <Select value={form.subject} onValueChange={(v) => setForm((p) => ({ ...p, subject: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الصف</Label>
                <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>الشعبة</Label>
                <Select value={form.section} onValueChange={(v) => setForm((p) => ({ ...p, section: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SECTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>تاريخ التسليم</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label>الدرجة العظمى</Label>
                <Input
                  type="number"
                  value={form.maxScore}
                  onChange={(e) => setForm((p) => ({ ...p, maxScore: e.target.value }))}
                  className="rounded-xl"
                />
              </div>
            </div>

            {/* File Attachments */}
            <div>
              <Label>المرفقات</Label>
              <div className="mt-1 flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl gap-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  رفع ملف
                </Button>
              </div>
              {attachmentFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {attachmentFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="text-sm text-gray-600 truncate flex-1">{getAttachmentName(file)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 text-gray-400 hover:text-red-500 shrink-0"
                        onClick={() => removeAttachment(idx)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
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
              className="w-full bg-teal-600 hover:bg-teal-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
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
        <motion.div variants={itemVariants}>
          <Card className="border-0 bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-md rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg"><ClipboardList className="w-5 h-5" /></div>
                <div>
                  <p className="text-teal-100 text-xs">إجمالي الواجبات</p>
                  <p className="text-2xl font-bold">{total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card className="border-0 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-md rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg"><Unlock className="w-5 h-5" /></div>
                <div>
                  <p className="text-emerald-100 text-xs">نشطة</p>
                  <p className="text-2xl font-bold">{stats.active}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card className="border-0 bg-gradient-to-br from-sky-500 to-sky-600 text-white shadow-md rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg"><CheckCircle className="w-5 h-5" /></div>
                <div>
                  <p className="text-sky-100 text-xs">تم التقييم</p>
                  <p className="text-2xl font-bold">{stats.graded}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card className="border-0 bg-gradient-to-br from-red-500 to-red-600 text-white shadow-md rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg"><Calendar className="w-5 h-5" /></div>
                <div>
                  <p className="text-red-100 text-xs">متأخرة</p>
                  <p className="text-2xl font-bold">{stats.overdue}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} initial="hidden" animate="show">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في الواجبات..."
              className="pr-9 rounded-xl"
            />
          </div>
          <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الحالات</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterGrade} onValueChange={(v) => { setFilterGrade(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الصف" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الصفوف</SelectItem>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Homework Cards */}
      <motion.div variants={containerVariants} initial="hidden" animate="show">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <Card className="border-0 shadow-sm rounded-xl p-16 text-center">
              <ClipboardList className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-gray-400">لا توجد واجبات</p>
              <p className="text-xs text-gray-300 mt-1">أنشئ واجباً جديداً للبدء</p>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filtered.map((homework) => {
                const statusCfg = getStatusConfig(homework.status);
                const StatusIcon = statusCfg.icon;
                const overdue = homework.status === 'active' && isOverdue(homework.dueDate);
                const attachmentsList = homework.attachments ? (() => {
                  try { return JSON.parse(homework.attachments) as string[]; } catch { return []; }
                })() : [];

                return (
                  <motion.div
                    key={homework.id}
                    variants={itemVariants}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.4 } }}
                    exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
                  >
                    <Card className={`border-0 shadow-sm rounded-xl hover:shadow-md transition-all duration-200 ${overdue ? 'border-r-4 border-red-400' : ''}`}>
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                              <h3 className="font-bold text-gray-900 truncate">{homework.title}</h3>
                              <Badge className={`text-[10px] px-2 py-0.5 rounded-md ${statusCfg.color}`}>
                                <StatusIcon className="w-3 h-3 ml-1" />
                                {statusCfg.label}
                              </Badge>
                              {overdue && (
                                <Badge className="text-[10px] px-2 py-0.5 rounded-md bg-red-100 text-red-700">
                                  متأخر
                                </Badge>
                              )}
                              {homework.subject && (
                                <Badge variant="outline" className="text-[10px]">{homework.subject}</Badge>
                              )}
                            </div>
                            {homework.description && (
                              <p className="text-sm text-gray-500 line-clamp-2 mb-2">{homework.description}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                              {homework.grade && <span>الصف: {homework.grade}</span>}
                              {homework.section && <span>الشعبة: {homework.section}</span>}
                              {homework.dueDate && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  التسليم: {homework.dueDate}
                                </span>
                              )}
                              <span>الدرجة: {homework.maxScore}</span>
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {homework.submissionCount} تسليم
                              </span>
                              {attachmentsList.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <Paperclip className="w-3 h-3" />
                                  {attachmentsList.length} مرفق
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-center gap-2 shrink-0">
                            {/* Status Management Buttons */}
                            <div className="flex items-center gap-1">
                              {homework.status !== 'active' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs rounded-lg gap-1 text-emerald-600 hover:bg-emerald-50"
                                  onClick={() => handleChangeStatus(homework, 'active')}
                                >
                                  <Unlock className="w-3 h-3" />
                                  فتح
                                </Button>
                              )}
                              {homework.status !== 'closed' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs rounded-lg gap-1 text-gray-500 hover:bg-gray-100"
                                  onClick={() => handleChangeStatus(homework, 'closed')}
                                >
                                  <Lock className="w-3 h-3" />
                                  إغلاق
                                </Button>
                              )}
                              {homework.status !== 'graded' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs rounded-lg gap-1 text-sky-600 hover:bg-sky-50"
                                  onClick={() => handleChangeStatus(homework, 'graded')}
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  تقييم
                                </Button>
                              )}
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 text-gray-400 hover:text-teal-600 hover:bg-teal-50"
                                onClick={() => openEdit(homework)}
                                title="تعديل"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="w-8 h-8 text-gray-400 hover:text-red-600 hover:bg-red-50"
                                    title="حذف"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent dir="rtl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>حذف الواجب؟</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      سيتم حذف &quot;{homework.title}&quot; وجميع التسليمات المرتبطة به نهائياً.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(homework.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      حذف
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between mt-4 px-1">
            <p className="text-sm text-gray-500">
              عرض {((page - 1) * PAGE_SIZE) + 1} - {Math.min(page * PAGE_SIZE, total)} من {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg gap-1"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronRight className="w-4 h-4" />
                السابق
              </Button>
              <span className="text-sm text-gray-600">{page} / {totalPages}</span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg gap-1"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                التالي
                <ChevronLeft className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
