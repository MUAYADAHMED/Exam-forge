'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Megaphone, Plus, Trash2, Pencil, Search, Bell, AlertTriangle, Info, Volume2, Eye, EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

const ANNOUNCEMENT_TYPES = [
  { value: 'info', label: 'معلومات', color: 'bg-blue-100 text-blue-700 border-blue-200', bgIcon: 'bg-blue-500', icon: Info },
  { value: 'important', label: 'مهم', color: 'bg-amber-100 text-amber-700 border-amber-200', bgIcon: 'bg-amber-500', icon: AlertTriangle },
  { value: 'urgent', label: 'عاجل', color: 'bg-red-100 text-red-700 border-red-200', bgIcon: 'bg-red-500', icon: Bell },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: string;
  grade: string | null;
  createdBy: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function getTypeConfig(type: string) {
  return ANNOUNCEMENT_TYPES.find((t) => t.value === type) || ANNOUNCEMENT_TYPES[0];
}

function formatDate(dateStr: string) {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getRelativeTime(dateStr: string) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    if (diffDays < 7) return `منذ ${diffDays} يوم`;
    return date.toLocaleDateString('ar-SA');
  } catch {
    return '';
  }
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'info',
    grade: '',
  });

  const resetForm = () => {
    setForm({ title: '', content: '', type: 'info', grade: '' });
  };

  const fetchAnnouncements = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('type', filterType);
      const res = await fetch(`/api/announcements?${params.toString()}`);
      if (res.ok) setAnnouncements(await res.json());
    } catch {
      toast.error('حدث خطأ أثناء تحميل الإعلانات');
    }
  }, [filterType]);

  useEffect(() => {
    fetchAnnouncements().then(() => setLoading(false));
  }, [fetchAnnouncements]);

  const filtered = useMemo(() => {
    let result = announcements;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((a) => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
    }
    return result;
  }, [announcements, searchQuery]);

  const stats = useMemo(() => {
    const total = announcements.length;
    const active = announcements.filter((a) => a.isActive).length;
    const important = announcements.filter((a) => a.type === 'important').length;
    const urgent = announcements.filter((a) => a.type === 'urgent').length;
    return { total, active, important, urgent };
  }, [announcements]);

  const handleSave = async (isEdit: boolean) => {
    if (!form.title.trim() || !form.content.trim()) return toast.error('العنوان والمحتوى مطلوبان');
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        content: form.content.trim(),
        type: form.type,
        grade: form.grade || null,
      };

      let res: Response;
      if (isEdit && editingAnnouncement) {
        res = await fetch('/api/announcements', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingAnnouncement.id, ...body }),
        });
      } else {
        res = await fetch('/api/announcements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل الإعلان' : 'تمت إضافة الإعلان');
        setAddOpen(false);
        setEditOpen(false);
        setEditingAnnouncement(null);
        resetForm();
        fetchAnnouncements();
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
      const res = await fetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الإعلان');
        fetchAnnouncements();
      } else toast.error('فشل في الحذف');
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      const res = await fetch('/api/announcements', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: announcement.id, isActive: !announcement.isActive }),
      });
      if (res.ok) {
        toast.success(announcement.isActive ? 'تم تعطيل الإعلان' : 'تم تفعيل الإعلان');
        fetchAnnouncements();
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEdit = (a: Announcement) => {
    setEditingAnnouncement(a);
    setForm({
      title: a.title,
      content: a.content,
      type: a.type,
      grade: a.grade || '',
    });
    setEditOpen(true);
  };

  const typeFilterTabs = ['الكل', ...ANNOUNCEMENT_TYPES.map((t) => t.label)];
  const typeFilterValues = ['', ...ANNOUNCEMENT_TYPES.map((t) => t.value)];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-indigo-600" />
            الإعلانات
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة إعلانات المدرسة والملاحظات المهمة</p>
        </div>
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shadow-md shadow-indigo-200">
              <Plus className="w-4 h-4" />
              إضافة إعلان
            </Button>
          </DialogTrigger>
          <DialogContent dir="rtl" className="max-w-lg">
            <DialogHeader><DialogTitle>إضافة إعلان جديد</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>العنوان *</Label>
                <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="عنوان الإعلان" className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label>المحتوى *</Label>
                <Textarea value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} rows={5} placeholder="محتوى الإعلان..." className="mt-1 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>النوع</Label>
                  <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ANNOUNCEMENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label.replace(/ات$/, 'ة')}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>الصف</Label>
                  <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="جميع الصفوف" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الصفوف</SelectItem>
                      {GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => handleSave(false)} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
                {saving ? 'جارٍ الحفظ...' : 'نشر الإعلان'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingAnnouncement(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader><DialogTitle>تعديل الإعلان</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>العنوان *</Label>
              <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div>
              <Label>المحتوى *</Label>
              <Textarea value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} rows={5} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>النوع</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ANNOUNCEMENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label.replace(/ات$/, 'ة')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الصف</Label>
                <Select value={form.grade} onValueChange={(v) => setForm((p) => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="جميع الصفوف" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الصفوف</SelectItem>
                    {GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={() => handleSave(true)} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg shadow-indigo-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Volume2 className="w-5 h-5" /></div>
              <div>
                <p className="text-indigo-100 text-xs">إجمالي الإعلانات</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Eye className="w-5 h-5" /></div>
              <div>
                <p className="text-emerald-100 text-xs">النشطة</p>
                <p className="text-2xl font-bold">{stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><AlertTriangle className="w-5 h-5" /></div>
              <div>
                <p className="text-amber-100 text-xs">مهمة</p>
                <p className="text-2xl font-bold">{stats.important}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Bell className="w-5 h-5" /></div>
              <div>
                <p className="text-red-100 text-xs">عاجلة</p>
                <p className="text-2xl font-bold">{stats.urgent}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Search + Type Filter */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="البحث في الإعلانات..." className="pr-9 rounded-xl" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {typeFilterTabs.map((tab, idx) => {
            const val = typeFilterValues[idx];
            const isActive = filterType === val;
            const typeConfig = idx > 0 ? ANNOUNCEMENT_TYPES[idx - 1] : null;
            return (
              <button
                key={tab}
                onClick={() => setFilterType(val)}
                className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? typeConfig
                      ? `${typeConfig.bgIcon} text-white shadow-md`
                      : 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Announcement Cards */}
      <motion.div variants={itemVariants}>
        {filtered.length === 0 ? (
          <Card className="border-0 rounded-xl bg-white shadow-sm p-16 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-gray-100 rounded-2xl">
                <Megaphone className="w-12 h-12 text-gray-300" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-500">لا توجد إعلانات</h3>
                <p className="text-sm text-gray-400 mt-1">أضف إعلاناً جديداً للبدء</p>
              </div>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filtered.map((announcement) => {
                const cfg = getTypeConfig(announcement.type);
                const TypeIcon = cfg.icon;
                const bgOnly = cfg.bgIcon;
                return (
                  <motion.div
                    key={announcement.id}
                    variants={itemVariants}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.4 } }}
                    exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
                  >
                    <Card className={`border-2 rounded-xl ${cfg.color} hover:shadow-md transition-all duration-200 ${!announcement.isActive ? 'opacity-60' : ''}`}>
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2.5 mb-3">
                              <div className={`p-1.5 rounded-lg ${bgOnly} text-white shrink-0`}>
                                <TypeIcon className="w-4 h-4" />
                              </div>
                              <h3 className="font-bold text-gray-900 truncate">{announcement.title}</h3>
                              <Badge className={`${cfg.color} text-[10px] border font-medium`}>
                                {cfg.label.replace(/ات$/, 'ة')}
                              </Badge>
                              {announcement.grade && (
                                <Badge variant="outline" className="text-[10px]">{announcement.grade}</Badge>
                              )}
                              {!announcement.isActive && (
                                <Badge className="bg-gray-100 text-gray-500 text-[10px] border-0">غير نشط</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-3">
                              {announcement.content}
                            </p>
                            <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
                              <span>{getRelativeTime(announcement.createdAt)}</span>
                              <span className="text-gray-300">•</span>
                              <span>{formatDate(announcement.createdAt)}</span>
                              {announcement.createdBy && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>بواسطة: {announcement.createdBy}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col items-center gap-3 shrink-0">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className={`h-8 gap-1.5 text-xs rounded-lg ${announcement.isActive ? 'text-emerald-600 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'}`}
                                onClick={() => toggleActive(announcement)}
                                title={announcement.isActive ? 'إلغاء التفعيل' : 'تفعيل'}
                              >
                                {announcement.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                {announcement.isActive ? 'نشط' : 'معطل'}
                              </Button>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                onClick={() => openEdit(announcement)}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="w-8 h-8 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent dir="rtl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>حذف الإعلان؟</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      سيتم حذف &quot;{announcement.title}&quot; نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(announcement.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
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
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
