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
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Wallet, Plus, Trash2, Pencil, Search, CheckCircle, Clock, AlertTriangle, DollarSign, CreditCard, Receipt,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SEMESTERS = ['النصف الأول', 'النصف الثاني'];
const PAYMENT_METHODS = ['نقدي', 'بنكي', 'تحويل'];
const STATUS_FILTERS = [
  { value: '', label: 'الكل' },
  { value: 'pending', label: 'معلق' },
  { value: 'partial', label: 'جزئي' },
  { value: 'paid', label: 'مدفوع' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface FeePayment {
  id: string;
  studentId: string | null;
  studentName: string | null;
  grade: string | null;
  amount: number;
  paidAmount: number;
  status: string;
  semester: string | null;
  paymentDate: string | null;
  paymentMethod: string | null;
  receiptNumber: string | null;
  notes: string | null;
  createdAt: string;
}

interface FeeStats {
  total: number;
  collected: number;
  pending: number;
  totalPayments: number;
  paidCount: number;
  pendingCount: number;
}

interface StudentInfo {
  id: string;
  name: string;
  grade: string | null;
}

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  paid: { label: 'مدفوع', color: 'text-green-700', bg: 'bg-green-100', icon: CheckCircle },
  partial: { label: 'جزئي', color: 'text-amber-700', bg: 'bg-amber-100', icon: Clock },
  pending: { label: 'معلق', color: 'text-red-700', bg: 'bg-red-100', icon: AlertTriangle },
};

export default function FeesPage() {
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [stats, setStats] = useState<FeeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<FeePayment | null>(null);

  const [form, setForm] = useState({
    studentName: '',
    grade: '',
    amount: '',
    paidAmount: '',
    semester: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: '',
    receiptNumber: '',
    notes: '',
  });

  const resetForm = () => {
    setForm({
      studentName: '', grade: '', amount: '', paidAmount: '',
      semester: '', paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: '', receiptNumber: '', notes: '',
    });
  };

  const fetchPayments = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterGrade) params.set('grade', filterGrade);
    if (filterStatus) params.set('status', filterStatus);
    if (filterSemester) params.set('semester', filterSemester);
    try {
      const res = await fetch(`/api/fees?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const data = Array.isArray(json) ? json : (json.data || []);
        setPayments(data);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل البيانات');
    }
  }, [filterGrade, filterStatus, filterSemester]);

  const fetchStats = useCallback(async () => {
    try {
      const params = new URLSearchParams({ stats: 'true' });
      if (filterGrade) params.set('grade', filterGrade);
      if (filterSemester) params.set('semester', filterSemester);
      const res = await fetch(`/api/fees?${params.toString()}`);
      if (res.ok) setStats(await res.json());
    } catch {
      // silent
    }
  }, [filterGrade, filterSemester]);

  const fetchStudents = useCallback(async () => {
    try {
      const res = await fetch('/api/students');
      if (res.ok) {
        const json = await res.json();
        const data = Array.isArray(json) ? json : (json.data || []);
        setStudents(data.map((s: Record<string, unknown>) => ({
          id: s.id as string,
          name: s.name as string,
          grade: (s.grade || (s.classSection as Record<string, unknown>)?.grade || null) as string | null,
        })));
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchPayments(), fetchStats(), fetchStudents()]).then(() => setLoading(false));
  }, [fetchPayments, fetchStats, fetchStudents]);

  const filtered = useMemo(() => {
    if (!searchQuery) return payments;
    const q = searchQuery.toLowerCase();
    return payments.filter((p) =>
      (p.studentName && p.studentName.toLowerCase().includes(q)) ||
      (p.receiptNumber && p.receiptNumber.toLowerCase().includes(q))
    );
  }, [payments, searchQuery]);

  // Compute overdue: pending payments (not paid at all)
  const overdueAmount = useMemo(() => {
    return payments
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + (p.amount - p.paidAmount), 0);
  }, [payments]);

  const handleSave = async (isEdit: boolean) => {
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) return toast.error('المبلغ غير صالح');
    setSaving(true);
    try {
      const paidAmount = parseFloat(form.paidAmount) || 0;
      const body = {
        studentName: form.studentName.trim() || null,
        grade: form.grade || null,
        amount,
        paidAmount,
        semester: form.semester || null,
        paymentDate: form.paymentDate || null,
        paymentMethod: form.paymentMethod || null,
        receiptNumber: form.receiptNumber.trim() || null,
        notes: form.notes.trim() || null,
      };

      let res: Response;
      if (isEdit && editingPayment) {
        res = await fetch('/api/fees', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingPayment.id, ...body }),
        });
      } else {
        res = await fetch('/api/fees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل السجل بنجاح' : 'تمت إضافة السجل بنجاح');
        setAddOpen(false);
        setEditOpen(false);
        setEditingPayment(null);
        resetForm();
        fetchPayments();
        fetchStats();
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

  const handleMarkPaid = async (payment: FeePayment) => {
    try {
      const res = await fetch('/api/fees', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: payment.id,
          paidAmount: payment.amount,
          paymentDate: new Date().toISOString().split('T')[0],
          status: 'paid',
        }),
      });
      if (res.ok) {
        toast.success(`تم تسجيل دفعة ${payment.studentName} بالكامل`);
        fetchPayments();
        fetchStats();
      } else {
        toast.error('فشل في تحديث الحالة');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/fees?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف السجل');
        fetchPayments();
        fetchStats();
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEdit = (p: FeePayment) => {
    setEditingPayment(p);
    setForm({
      studentName: p.studentName || '',
      grade: p.grade || '',
      amount: String(p.amount),
      paidAmount: String(p.paidAmount),
      semester: p.semester || '',
      paymentDate: p.paymentDate || new Date().toISOString().split('T')[0],
      paymentMethod: p.paymentMethod || '',
      receiptNumber: p.receiptNumber || '',
      notes: p.notes || '',
    });
    setEditOpen(true);
  };

  const statsCards = [
    {
      label: 'إجمالي الرسوم',
      value: stats ? stats.total.toLocaleString() : '0',
      icon: DollarSign,
      gradient: 'from-indigo-500 to-indigo-600',
      lightColor: 'text-indigo-100',
    },
    {
      label: 'المحصّل',
      value: stats ? stats.collected.toLocaleString() : '0',
      icon: CheckCircle,
      gradient: 'from-green-500 to-green-600',
      lightColor: 'text-green-100',
    },
    {
      label: 'قيد الانتظار',
      value: stats ? stats.pending.toLocaleString() : '0',
      icon: Clock,
      gradient: 'from-amber-500 to-amber-600',
      lightColor: 'text-amber-100',
    },
    {
      label: 'متأخر',
      value: overdueAmount.toLocaleString(),
      icon: AlertTriangle,
      gradient: 'from-red-500 to-red-600',
      lightColor: 'text-red-100',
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
            <Wallet className="w-7 h-7 text-indigo-600" />
            الرسوم الدراسية
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة ومتابعة الرسوم الدراسية والمدفوعات</p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
        >
          <Plus className="w-4 h-4" />
          إضافة سجل رسوم
        </Button>
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
          <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>إضافة سجل رسوم جديد</DialogTitle><DialogDescription className="sr-only">إضافة سجل رسوم دراسي جديد</DialogDescription></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>اسم الطالب</Label>
                <Select value={form.studentName} onValueChange={(v) => setForm((p) => ({ ...p, studentName: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر الطالب" /></SelectTrigger>
                  <SelectContent className="max-h-60">
                    {students
                      .filter((s) => !filterGrade || s.grade === filterGrade)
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
                <div>
                  <Label>الفصل الدراسي</Label>
                  <Select value={form.semester} onValueChange={(v) => setForm((p) => ({ ...p, semester: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر الفصل" /></SelectTrigger>
                    <SelectContent>
                      {SEMESTERS.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>المبلغ الإجمالي *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                    className="mt-1 rounded-xl"
                  />
                </div>
                <div>
                  <Label>المبلغ المدفوع</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.paidAmount}
                    onChange={(e) => setForm((p) => ({ ...p, paidAmount: e.target.value }))}
                    className="mt-1 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>تاريخ الدفع</Label>
                  <Input
                    type="date"
                    value={form.paymentDate}
                    onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))}
                    className="mt-1 rounded-xl"
                  />
                </div>
                <div>
                  <Label>طريقة الدفع</Label>
                  <Select value={form.paymentMethod} onValueChange={(v) => setForm((p) => ({ ...p, paymentMethod: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر الطريقة" /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>رقم الإيصال</Label>
                <Input
                  value={form.receiptNumber}
                  onChange={(e) => setForm((p) => ({ ...p, receiptNumber: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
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
                {saving ? 'جارٍ الحفظ...' : 'إضافة السجل'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingPayment(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>تعديل سجل الرسوم</DialogTitle><DialogDescription className="sr-only">تعديل بيانات سجل الرسوم المحدد</DialogDescription></DialogHeader>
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
                <Label>المبلغ الإجمالي</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label>المبلغ المدفوع</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.paidAmount}
                  onChange={(e) => setForm((p) => ({ ...p, paidAmount: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>تاريخ الدفع</Label>
                <Input
                  type="date"
                  value={form.paymentDate}
                  onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label>طريقة الدفع</Label>
                <Select value={form.paymentMethod} onValueChange={(v) => setForm((p) => ({ ...p, paymentMethod: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              placeholder="بحث بالاسم أو رقم الإيصال..."
              className="pr-9 rounded-xl"
            />
          </div>
          <Select value={filterGrade} onValueChange={(v) => setFilterGrade(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الصف" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الصفوف</SelectItem>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-36 rounded-xl"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((s) => (
                <SelectItem key={s.value || 'all'} value={s.value || 'all'}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterSemester} onValueChange={(v) => setFilterSemester(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الفصل" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الفصول</SelectItem>
              {SEMESTERS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Fees Table */}
      <motion.div variants={containerVariants} initial="hidden" animate="show">
        <Card className="border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10">
                  <TableRow className="bg-indigo-50/80 hover:bg-indigo-50/80">
                    <TableHead>اسم الطالب</TableHead>
                    <TableHead className="hidden md:table-cell">الصف</TableHead>
                    <TableHead className="text-center">المبلغ</TableHead>
                    <TableHead className="text-center">المدفوع</TableHead>
                    <TableHead className="text-center">المتبقي</TableHead>
                    <TableHead className="text-center">الحالة</TableHead>
                    <TableHead className="hidden lg:table-cell">الفصل</TableHead>
                    <TableHead className="text-center">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                        <Wallet className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>لا توجد سجلات رسوم</p>
                        <p className="text-xs mt-1">أضف سجلاً جديداً أو قم بتغيير الفلاتر</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((payment) => {
                      const remaining = payment.amount - payment.paidAmount;
                      const cfg = statusConfig[payment.status] || statusConfig.pending;
                      const StatusIcon = cfg.icon;
                      return (
                        <motion.tr
                          key={payment.id}
                          variants={itemVariants}
                          className="group hover:bg-gray-50/50 border-b transition-colors"
                        >
                          <TableCell className="font-medium">{payment.studentName || '-'}</TableCell>
                          <TableCell className="hidden md:table-cell text-gray-500">{payment.grade || '-'}</TableCell>
                          <TableCell className="text-center font-semibold">{payment.amount.toLocaleString()}</TableCell>
                          <TableCell className="text-center text-green-600 font-semibold">
                            {payment.paidAmount.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`font-semibold ${remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
                              {remaining.toLocaleString()}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className={`text-[10px] px-2 py-0.5 rounded-md ${cfg.bg} ${cfg.color}`}>
                              <StatusIcon className="w-3 h-3 ml-1" />
                              {cfg.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-gray-500 text-sm">
                            {payment.semester || '-'}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              {payment.status !== 'paid' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50 text-xs rounded-lg gap-1"
                                  onClick={() => handleMarkPaid(payment)}
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  دفع
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                                onClick={() => openEdit(payment)}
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
                                    <AlertDialogTitle>حذف سجل الرسوم؟</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      سيتم حذف سجل رسوم {payment.studentName} نهائياً ولا يمكن التراجع عن هذا الإجراء.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(payment.id)}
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
