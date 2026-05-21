'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  CalendarDays, Plus, Trash2, Pencil, CalendarCheck, GraduationCap, PartyPopper, Clock,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

const EVENT_TYPES = [
  { value: 'event', label: 'فعاليات', color: 'bg-blue-500', light: 'bg-blue-50 border-blue-200', text: 'text-blue-700', ring: 'ring-blue-200' },
  { value: 'holiday', label: 'إجازات', color: 'bg-green-500', light: 'bg-green-50 border-green-200', text: 'text-green-700', ring: 'ring-green-200' },
  { value: 'exam', label: 'اختبارات', color: 'bg-red-500', light: 'bg-red-50 border-red-200', text: 'text-red-700', ring: 'ring-red-200' },
  { value: 'meeting', label: 'اجتماعات', color: 'bg-purple-500', light: 'bg-purple-50 border-purple-200', text: 'text-purple-700', ring: 'ring-purple-200' },
  { value: 'deadline', label: 'مواعيد نهائية', color: 'bg-orange-500', light: 'bg-orange-50 border-orange-200', text: 'text-orange-700', ring: 'ring-orange-200' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface AcademicEvent {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  type: string;
  grade: string | null;
  createdAt: string;
}

function getTypeConfig(type: string) {
  return EVENT_TYPES.find((t) => t.value === type) || EVENT_TYPES[0];
}

function formatDateAr(dateStr: string) {
  try {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getShortDate(dateStr: string) {
  try {
    const date = new Date(dateStr + 'T00:00:00');
    const day = date.getDate();
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return `${day} ${monthNames[date.getMonth()]}`;
  } catch {
    return dateStr;
  }
}

function getDayName(dateStr: string) {
  try {
    const date = new Date(dateStr + 'T00:00:00');
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return days[date.getDay()];
  } catch {
    return '';
  }
}

export default function CalendarPage() {
  const [events, setEvents] = useState<AcademicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicEvent | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    type: 'event',
    grade: '',
  });

  const resetForm = () => {
    setForm({ title: '', description: '', startDate: '', endDate: '', type: 'event', grade: '' });
  };

  const fetchEvents = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('type', filterType);
      const res = await fetch(`/api/calendar?${params.toString()}`);
      if (res.ok) setEvents(await res.json());
    } catch {
      toast.error('حدث خطأ أثناء تحميل الفعاليات');
    }
  }, [filterType]);

  useEffect(() => {
    fetchEvents().then(() => setLoading(false));
  }, [fetchEvents]);

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const currentMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

  const thisMonthEvents = useMemo(
    () => events.filter((e) => e.startDate.startsWith(currentMonthStr)),
    [events, currentMonthStr]
  );
  const upcomingExams = useMemo(
    () => events.filter((e) => e.type === 'exam' && new Date(e.startDate) >= today),
    [events]
  );
  const holidays = useMemo(
    () => events.filter((e) => e.type === 'holiday'),
    [events]
  );

  const filteredEvents = useMemo(() => {
    if (!filterType) return events;
    return events.filter((e) => e.type === filterType);
  }, [events, filterType]);

  const handleSave = async (isEdit: boolean) => {
    if (!form.title.trim() || !form.startDate) return toast.error('العنوان والتاريخ مطلوبان');
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        startDate: form.startDate,
        endDate: form.endDate || null,
        type: form.type,
        grade: form.grade || null,
      };

      let res: Response;
      if (isEdit && editingEvent) {
        res = await fetch('/api/calendar', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingEvent.id, ...body }),
        });
      } else {
        res = await fetch('/api/calendar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل الفعالية' : 'تمت إضافة الفعالية');
        setAddOpen(false);
        setEditOpen(false);
        setEditingEvent(null);
        resetForm();
        fetchEvents();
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
      const res = await fetch(`/api/calendar?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الفعالية');
        fetchEvents();
      } else toast.error('فشل في الحذف');
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEdit = (e: AcademicEvent) => {
    setEditingEvent(e);
    setForm({
      title: e.title,
      description: e.description || '',
      startDate: e.startDate,
      endDate: e.endDate || '',
      type: e.type,
      grade: e.grade || '',
    });
    setEditOpen(true);
  };

  const filterTabs = ['الكل', ...EVENT_TYPES.map((t) => t.label)];
  const filterValues = ['', ...EVENT_TYPES.map((t) => t.value)];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CalendarDays className="w-7 h-7 text-indigo-600" />
            التقويم الأكاديمي
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة الفعاليات والإجازات والمواعيد الأكاديمية</p>
        </div>
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shadow-md shadow-indigo-200">
              <Plus className="w-4 h-4" />
              إضافة فعالية
            </Button>
          </DialogTrigger>
          <DialogContent dir="rtl" className="max-w-lg">
            <DialogHeader><DialogTitle>إضافة فعالية جديدة</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>العنوان *</Label>
                <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="عنوان الفعالية" className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label>الوصف</Label>
                <Textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={3} placeholder="وصف اختياري للفعالية" className="mt-1 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>تاريخ البدء *</Label>
                  <Input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
                <div>
                  <Label>تاريخ الانتهاء</Label>
                  <Input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>النوع</Label>
                  <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                    <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EVENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label.replace(/ة$/, '')}</SelectItem>)}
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
                {saving ? 'جارٍ الحفظ...' : 'إضافة الفعالية'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingEvent(null); resetForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader><DialogTitle>تعديل الفعالية</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>العنوان *</Label>
              <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div>
              <Label>الوصف</Label>
              <Textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={3} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>تاريخ البدء *</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label>تاريخ الانتهاء</Label>
                <Input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>النوع</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EVENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label.replace(/ة$/, '')}</SelectItem>)}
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
              <div className="p-2.5 bg-white/20 rounded-xl"><CalendarDays className="w-5 h-5" /></div>
              <div>
                <p className="text-indigo-100 text-xs">إجمالي الفعاليات</p>
                <p className="text-2xl font-bold">{events.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><CalendarCheck className="w-5 h-5" /></div>
              <div>
                <p className="text-blue-100 text-xs">فعاليات الشهر</p>
                <p className="text-2xl font-bold">{thisMonthEvents.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><GraduationCap className="w-5 h-5" /></div>
              <div>
                <p className="text-red-100 text-xs">اختبارات قادمة</p>
                <p className="text-2xl font-bold">{upcomingExams.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg shadow-green-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><PartyPopper className="w-5 h-5" /></div>
              <div>
                <p className="text-green-100 text-xs">الإجازات</p>
                <p className="text-2xl font-bold">{holidays.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Type Filter Buttons */}
      <motion.div variants={itemVariants} className="flex gap-2 flex-wrap">
        {filterTabs.map((tab, idx) => {
          const val = filterValues[idx];
          const isActive = filterType === val;
          const typeConfig = idx > 0 ? EVENT_TYPES[idx - 1] : null;
          return (
            <button
              key={tab}
              onClick={() => setFilterType(val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? typeConfig
                    ? `${typeConfig.color} text-white shadow-md`
                    : 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                  : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </motion.div>

      {/* Event Cards Grid */}
      <motion.div variants={itemVariants}>
        {filteredEvents.length === 0 ? (
          <Card className="border-0 rounded-xl bg-white shadow-sm p-16 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-gray-100 rounded-2xl">
                <CalendarDays className="w-12 h-12 text-gray-300" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-500">لا توجد فعاليات</h3>
                <p className="text-sm text-gray-400 mt-1">أضف فعالية جديدة للبدء</p>
              </div>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEvents.map((ev) => {
              const cfg = getTypeConfig(ev.type);
              const isPast = new Date(ev.startDate) < today;
              return (
                <motion.div
                  key={ev.id}
                  variants={itemVariants}
                  whileHover={{ y: -2, transition: { duration: 0.2 } }}
                >
                  <Card className={`border-2 ${cfg.light} rounded-xl hover:shadow-lg transition-all duration-200 overflow-hidden ${isPast ? 'opacity-70' : ''}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`w-2.5 h-2.5 rounded-full ${cfg.color} shrink-0`} />
                            <h4 className="font-bold text-gray-900 text-sm truncate">{ev.title}</h4>
                          </div>
                          {ev.description && (
                            <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">{ev.description}</p>
                          )}
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{formatDateAr(ev.startDate)}</span>
                              <span className="text-gray-300">|</span>
                              <span>{getDayName(ev.startDate)}</span>
                            </div>
                            {ev.endDate && ev.endDate !== ev.startDate && (
                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                <span className="w-3.5" />
                                <span>حتى {formatDateAr(ev.endDate)}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-3">
                            <Badge className={`${cfg.light} ${cfg.text} text-[10px] border font-medium`}>
                              {cfg.label.replace(/ة$/, '')}
                            </Badge>
                            {ev.grade && (
                              <Badge variant="outline" className="text-[10px]">{ev.grade}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="w-8 h-8 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                            onClick={() => openEdit(ev)}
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
                                <AlertDialogTitle>حذف الفعالية؟</AlertDialogTitle>
                                <AlertDialogDescription>
                                  سيتم حذف &quot;{ev.title}&quot; نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(ev.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
