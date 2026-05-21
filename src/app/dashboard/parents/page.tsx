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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users, Plus, Trash2, Pencil, Search, Phone, Mail, CheckCircle, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { toast } from 'sonner';

const RELATION_TYPES = [
  { value: 'father', label: 'أب' },
  { value: 'mother', label: 'أم' },
  { value: 'guardian', label: 'ولي أمر' },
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

interface Parent {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  relation: string;
  studentIds: string | null;
  isActive: boolean;
  createdAt: string;
}

interface PaginatedResponse {
  parents: Parent[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function ParentsPage() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    relation: 'father',
    isActive: true,
  });

  const resetForm = () => {
    setForm({ name: '', phone: '', email: '', relation: 'father', isActive: true });
  };

  const fetchParents = useCallback(async (page: number = currentPage) => {
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('pageSize', PAGE_SIZE.toString());
      if (searchQuery) params.set('search', searchQuery);

      const res = await fetch(`/api/parents?${params.toString()}`);
      if (res.ok) {
        const data: PaginatedResponse = await res.json();
        setParents(data.parents);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setCurrentPage(data.page);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل أولياء الأمور');
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    fetchParents(1).then(() => setLoading(false));
  }, [searchQuery]);

  useEffect(() => {
    if (!loading) fetchParents(currentPage);
  }, [currentPage]);

  const activeParents = parents.filter((p) => p.isActive);

  const handleSave = async (isEdit: boolean) => {
    if (!form.name.trim()) return toast.error('اسم ولي الأمر مطلوب');
    setSaving(true);
    try {
      const body = {
        ...(isEdit && editingParent ? { id: editingParent.id } : {}),
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        relation: form.relation,
        isActive: form.isActive,
      };

      let res: Response;
      if (isEdit && editingParent) {
        res = await fetch('/api/parents', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/parents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل بيانات ولي الأمر' : 'تمت إضافة ولي الأمر');
        setAddOpen(false);
        setEditOpen(false);
        setEditingParent(null);
        resetForm();
        fetchParents(currentPage);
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
      const res = await fetch(`/api/parents?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف ولي الأمر');
        fetchParents(currentPage);
      } else toast.error('فشل في حذف ولي الأمر');
    } catch {
      toast.error('حدث خطأ أثناء حذف ولي الأمر');
    }
  };

  const openEdit = (parent: Parent) => {
    setEditingParent(parent);
    setForm({
      name: parent.name,
      phone: parent.phone || '',
      email: parent.email || '',
      relation: parent.relation,
      isActive: parent.isActive,
    });
    setEditOpen(true);
  };

  const getRelationLabel = (relation: string) => {
    const found = RELATION_TYPES.find(t => t.value === relation);
    return found ? found.label : relation;
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }

    return (
      <div className="flex items-center justify-center gap-2 mt-6">
        <Button
          variant="outline"
          size="icon"
          className="rounded-lg h-8 w-8"
          disabled={currentPage <= 1}
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
        {pages.map((page, idx) => (
          typeof page === 'number' ? (
            <Button
              key={idx}
              variant={page === currentPage ? 'default' : 'outline'}
              size="icon"
              className={`rounded-lg h-8 w-8 ${page === currentPage ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </Button>
          ) : (
            <span key={idx} className="px-1 text-gray-400">...</span>
          )
        ))}
        <Button
          variant="outline"
          size="icon"
          className="rounded-lg h-8 w-8"
          disabled={currentPage >= totalPages}
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm text-gray-500 mr-2">
          {total} ولي أمر
        </span>
      </div>
    );
  };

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Users className="w-7 h-7 text-emerald-600" />
            أولياء الأمور
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة بيانات أولياء الأمور والتواصل معهم</p>
        </div>
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 rounded-xl gap-2 shadow-md shadow-emerald-200">
              <Plus className="w-4 h-4" />
              إضافة ولي أمر
            </Button>
          </DialogTrigger>
          <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>إضافة ولي أمر جديد</DialogTitle>
              <DialogDescription className="sr-only">إضافة ولي أمر جديد إلى النظام</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>الاسم *</Label>
                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="أدخل اسم ولي الأمر" className="mt-1 rounded-xl" />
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
                <Label>صلة القرابة</Label>
                <Select value={form.relation} onValueChange={(v) => setForm((p) => ({ ...p, relation: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RELATION_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-xl border p-3">
                <Label htmlFor="isActive-add" className="text-sm text-gray-700">الحالة: نشط</Label>
                <Switch id="isActive-add" checked={form.isActive} onCheckedChange={(checked) => setForm((p) => ({ ...p, isActive: checked }))} />
              </div>
              <Button onClick={() => handleSave(false)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
                {saving ? 'جارٍ الحفظ...' : 'إضافة ولي الأمر'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingParent(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل بيانات ولي الأمر</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات ولي الأمر المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>الاسم *</Label>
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
              <Label>صلة القرابة</Label>
              <Select value={form.relation} onValueChange={(v) => setForm((p) => ({ ...p, relation: v }))}>
                <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RELATION_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <Label htmlFor="isActive-edit" className="text-sm text-gray-700">الحالة: نشط</Label>
              <Switch id="isActive-edit" checked={form.isActive} onCheckedChange={(checked) => setForm((p) => ({ ...p, isActive: checked }))} />
            </div>
            <Button onClick={() => handleSave(true)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Users className="w-5 h-5" /></div>
              <div>
                <p className="text-emerald-100 text-xs">إجمالي أولياء الأمور</p>
                <p className="text-2xl font-bold">{total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><CheckCircle className="w-5 h-5" /></div>
              <div>
                <p className="text-teal-100 text-xs">النشطون (في الصفحة الحالية)</p>
                <p className="text-2xl font-bold">{activeParents.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Phone className="w-5 h-5" /></div>
              <div>
                <p className="text-amber-100 text-xs"> بأرقام هواتف</p>
                <p className="text-2xl font-bold">{parents.filter(p => p.phone).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Search */}
      <motion.div variants={itemVariants}>
        <div className="relative max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بالاسم أو الهاتف أو البريد..."
            className="pr-9 rounded-xl"
          />
        </div>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <Card className="border-0 rounded-xl bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/80 dark:bg-gray-800/80 hover:bg-gray-50/80 dark:hover:bg-gray-800/80">
                    <TableHead className="font-semibold">الاسم</TableHead>
                    <TableHead className="hidden sm:table-cell font-semibold">الهاتف</TableHead>
                    <TableHead className="hidden md:table-cell font-semibold">البريد</TableHead>
                    <TableHead className="text-center font-semibold">صلة القرابة</TableHead>
                    <TableHead className="text-center font-semibold">الحالة</TableHead>
                    <TableHead className="text-center font-semibold">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-16">
                        <div className="flex flex-col items-center gap-3">
                          <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-2xl">
                            <Users className="w-10 h-10 text-gray-300" />
                          </div>
                          <div className="text-center">
                            <p className="text-gray-500 font-medium">لا يوجد أولياء أمور</p>
                            <p className="text-gray-400 text-sm mt-1">أضف ولي أمر جديد للبدء</p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    parents.map((parent) => (
                      <TableRow key={parent.id} className="group hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors">
                        <TableCell className="font-medium text-gray-900 dark:text-gray-100">{parent.name}</TableCell>
                        <TableCell className="hidden sm:table-cell text-gray-500">{parent.phone || '—'}</TableCell>
                        <TableCell className="hidden md:table-cell text-gray-500">{parent.email || '—'}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs">{getRelationLabel(parent.relation)}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className={`text-[10px] border-0 ${parent.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                            {parent.isActive ? 'نشط' : 'غير نشط'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                              onClick={() => openEdit(parent)}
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
                                  <AlertDialogTitle>حذف ولي الأمر؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    سيتم حذف &quot;{parent.name}&quot; نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(parent.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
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

      {/* Pagination */}
      {renderPagination()}
    </motion.div>
  );
}
