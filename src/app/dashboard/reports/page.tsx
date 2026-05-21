'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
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
  FileBarChart, Plus, Trash2, Pencil, Search, FileDown, FileSpreadsheet,
  ChevronRight, ChevronLeft, Calendar, Filter,
} from 'lucide-react';
import { toast } from 'sonner';

const REPORT_TYPES = [
  { value: 'financial', label: 'تقرير مالي', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'administrative', label: 'تقرير إداري', color: 'bg-violet-100 text-violet-700' },
  { value: 'academic', label: 'تقرير أكاديمي', color: 'bg-sky-100 text-sky-700' },
  { value: 'attendance', label: 'تقرير الحضور', color: 'bg-amber-100 text-amber-700' },
  { value: 'custom', label: 'تقرير مخصص', color: 'bg-gray-100 text-gray-700' },
];

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SEMESTERS = ['النصف الأول', 'النصف الثاني'];
const PAGE_SIZE = 20;

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface SavedReport {
  id: string;
  title: string;
  type: string;
  parameters: string | null;
  description: string | null;
  grade: string | null;
  semester: string | null;
  dateFrom: string | null;
  dateTo: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

function getTypeConfig(type: string) {
  return REPORT_TYPES.find((t) => t.value === type) || REPORT_TYPES[4];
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

export default function ReportsPage() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<SavedReport | null>(null);

  const [form, setForm] = useState({
    title: '',
    type: 'custom',
    description: '',
    grade: '',
    semester: '',
    dateFrom: '',
    dateTo: '',
  });

  const resetForm = () => {
    setForm({ title: '', type: 'custom', description: '', grade: '', semester: '', dateFrom: '', dateTo: '' });
  };

  const fetchReports = useCallback(async () => {
    const params = new URLSearchParams();
    params.set('take', String(PAGE_SIZE));
    params.set('skip', String((page - 1) * PAGE_SIZE));
    if (filterType) params.set('type', filterType);
    try {
      const res = await fetch(`/api/reports?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setReports(json.data || []);
        setTotal(json.total || 0);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل التقارير');
    }
  }, [page, filterType]);

  useEffect(() => {
    fetchReports().then(() => setLoading(false));
  }, [fetchReports]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filtered = useMemo(() => {
    if (!searchQuery) return reports;
    const q = searchQuery.toLowerCase();
    return reports.filter((r) =>
      r.title.toLowerCase().includes(q) ||
      (r.description && r.description.toLowerCase().includes(q))
    );
  }, [reports, searchQuery]);

  const handleSave = async (isEdit: boolean) => {
    if (!form.title.trim()) return toast.error('عنوان التقرير مطلوب');
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        type: form.type,
        description: form.description.trim() || null,
        grade: form.grade || null,
        semester: form.semester || null,
        dateFrom: form.dateFrom || null,
        dateTo: form.dateTo || null,
        ...(isEdit && editingReport ? { id: editingReport.id } : {}),
      };

      const res = await fetch('/api/reports', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل التقرير بنجاح' : 'تم إنشاء التقرير بنجاح');
        setAddOpen(false);
        setEditOpen(false);
        setEditingReport(null);
        resetForm();
        fetchReports();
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
      const res = await fetch(`/api/reports?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف التقرير');
        fetchReports();
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEdit = (r: SavedReport) => {
    setEditingReport(r);
    setForm({
      title: r.title,
      type: r.type,
      description: r.description || '',
      grade: r.grade || '',
      semester: r.semester || '',
      dateFrom: r.dateFrom || '',
      dateTo: r.dateTo || '',
    });
    setEditOpen(true);
  };

  const handleExportPDF = async (report: SavedReport) => {
    try {
      toast.info('جارٍ تصدير التقرير كـ PDF...');
      const res = await fetch('/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'results' }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${report.title}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('تم تصدير التقرير بنجاح');
      } else {
        toast.error('فشل في تصدير PDF');
      }
    } catch {
      toast.error('حدث خطأ أثناء التصدير');
    }
  };

  const handleExportExcel = async (report: SavedReport) => {
    try {
      toast.info('جارٍ تصدير التقرير كـ Excel...');
      const res = await fetch('/api/export/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'results' }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${report.title}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('تم تصدير التقرير بنجاح');
      } else {
        toast.error('فشل في تصدير Excel');
      }
    } catch {
      toast.error('حدث خطأ أثناء التصدير');
    }
  };

  const statsCards = [
    {
      label: 'إجمالي التقارير',
      value: total,
      gradient: 'from-violet-500 to-violet-600',
      lightColor: 'text-violet-100',
    },
    {
      label: 'تقارير مالية',
      value: reports.filter((r) => r.type === 'financial').length,
      gradient: 'from-emerald-500 to-emerald-600',
      lightColor: 'text-emerald-100',
    },
    {
      label: 'تقارير أكاديمية',
      value: reports.filter((r) => r.type === 'academic').length,
      gradient: 'from-sky-500 to-sky-600',
      lightColor: 'text-sky-100',
    },
    {
      label: 'تقارير إدارية',
      value: reports.filter((r) => r.type === 'administrative').length,
      gradient: 'from-amber-500 to-amber-600',
      lightColor: 'text-amber-100',
    },
  ];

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
            <FileBarChart className="w-7 h-7 text-violet-600" />
            التقارير
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إنشاء وإدارة تقارير المدرسة</p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
        >
          <Plus className="w-4 h-4" />
          إنشاء تقرير جديد
        </Button>
      </motion.div>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>إنشاء تقرير جديد</DialogTitle>
            <DialogDescription className="sr-only">إنشاء تقرير مدرسي جديد</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>عنوان التقرير *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="أدخل عنوان التقرير"
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>نوع التقرير</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REPORT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الصف</Label>
                <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="جميع الصفوف" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الصفوف</SelectItem>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>الفصل الدراسي</Label>
                <Select value={form.semester} onValueChange={(v) => setForm((p) => ({ ...p, semester: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="الكل" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {SEMESTERS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>من تاريخ</Label>
                <Input
                  type="date"
                  value={form.dateFrom}
                  onChange={(e) => setForm((p) => ({ ...p, dateFrom: e.target.value }))}
                  className="rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label>إلى تاريخ</Label>
              <Input
                type="date"
                value={form.dateTo}
                onChange={(e) => setForm((p) => ({ ...p, dateTo: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label>وصف التقرير</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                className="mt-1 rounded-xl"
              />
            </div>
            <Button
              onClick={() => handleSave(false)}
              disabled={saving}
              className="w-full bg-violet-600 hover:bg-violet-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : 'إنشاء التقرير'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingReport(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل التقرير</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات التقرير المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>عنوان التقرير *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>نوع التقرير</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REPORT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الصف</Label>
                <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="جميع الصفوف" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الصفوف</SelectItem>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>الفصل الدراسي</Label>
                <Select value={form.semester} onValueChange={(v) => setForm((p) => ({ ...p, semester: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="الكل" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {SEMESTERS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>من تاريخ</Label>
                <Input
                  type="date"
                  value={form.dateFrom}
                  onChange={(e) => setForm((p) => ({ ...p, dateFrom: e.target.value }))}
                  className="rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label>إلى تاريخ</Label>
              <Input
                type="date"
                value={form.dateTo}
                onChange={(e) => setForm((p) => ({ ...p, dateTo: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label>وصف التقرير</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                className="mt-1 rounded-xl"
              />
            </div>
            <Button
              onClick={() => handleSave(true)}
              disabled={saving}
              className="w-full bg-violet-600 hover:bg-violet-700 rounded-xl"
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
        {statsCards.map((card) => (
          <motion.div key={card.label} variants={itemVariants}>
            <Card className={`border-0 bg-gradient-to-br ${card.gradient} text-white shadow-md rounded-xl`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <FileBarChart className="w-5 h-5" />
                  </div>
                  <div>
                    <p className={`${card.lightColor} text-xs`}>{card.label}</p>
                    <p className="text-2xl font-bold">{card.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} initial="hidden" animate="show">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في التقارير..."
              className="pr-9 rounded-xl"
            />
          </div>
          <Select value={filterType} onValueChange={(v) => { setFilterType(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-48 rounded-xl"><SelectValue placeholder="نوع التقرير" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الأنواع</SelectItem>
              {REPORT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Reports List */}
      <motion.div variants={containerVariants} initial="hidden" animate="show">
        <Card className="border-0 shadow-sm rounded-xl">
          <CardContent className="p-0">
            <div className="max-h-[500px] overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <FileBarChart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>لا توجد تقارير محفوظة</p>
                  <p className="text-xs mt-1">أنشئ تقريراً جديداً للبدء</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filtered.map((report) => {
                    const cfg = getTypeConfig(report.type);
                    return (
                      <motion.div
                        key={report.id}
                        variants={itemVariants}
                        className="p-4 hover:bg-gray-50/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={`text-[10px] px-2 py-0.5 rounded-md ${cfg.color}`}>
                                {cfg.label}
                              </Badge>
                              <h3 className="font-semibold text-gray-900 truncate">{report.title}</h3>
                            </div>
                            {report.description && (
                              <p className="text-sm text-gray-500 line-clamp-2 mb-2">{report.description}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                              {report.grade && (
                                <span className="flex items-center gap-1">
                                  <Filter className="w-3 h-3" />
                                  {report.grade}
                                </span>
                              )}
                              {report.semester && <span>{report.semester}</span>}
                              {report.dateFrom && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {report.dateFrom}{report.dateTo ? ` - ${report.dateTo}` : ''}
                                </span>
                              )}
                              <span>{formatDate(report.createdAt)}</span>
                              {report.createdBy && <span>بواسطة: {report.createdBy}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {/* Export Buttons - only for financial and administrative */}
                            {(report.type === 'financial' || report.type === 'administrative') && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-8 h-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                  onClick={() => handleExportPDF(report)}
                                  title="تصدير PDF"
                                >
                                  <FileDown className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-8 h-8 text-green-500 hover:text-green-600 hover:bg-green-50"
                                  onClick={() => handleExportExcel(report)}
                                  title="تصدير Excel"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-8 h-8 text-gray-400 hover:text-violet-600 hover:bg-violet-50"
                              onClick={() => openEdit(report)}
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
                                  <AlertDialogTitle>حذف التقرير؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    سيتم حذف &quot;{report.title}&quot; نهائياً ولا يمكن التراجع عن هذا الإجراء.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(report.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    حذف
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pagination */}
            {total > PAGE_SIZE && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/50">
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
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
