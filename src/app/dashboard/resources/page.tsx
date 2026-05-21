'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Package, Plus, Trash2, Pencil, Search, MapPin, Users, Clock, Calendar, X, CheckCircle,
  Building, Beaker, Wrench, HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';

// JWT payload decoder for client-side
function getCurrentUser() {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';');
  const authCookie = cookies.find(c => c.trim().startsWith('auth_token='));
  if (!authCookie) return null;
  const token = authCookie.split('=')[1];
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload;
  } catch { return null; }
}

const RESOURCE_TYPES = [
  { value: 'room', label: 'قاعة', icon: Building },
  { value: 'lab', label: 'مختبر', icon: Beaker },
  { value: 'equipment', label: 'جهاز', icon: Wrench },
  { value: 'other', label: 'أخرى', icon: HelpCircle },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface ResourceBooking {
  id: string;
  resourceId: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string | null;
  status: string;
  createdAt: string;
  resource?: { id: string; name: string; type: string };
}

interface Resource {
  id: string;
  name: string;
  type: string;
  location: string | null;
  capacity: number | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  bookings: ResourceBooking[];
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [editBookingOpen, setEditBookingOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [editingBooking, setEditingBooking] = useState<ResourceBooking | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('resources');

  // All bookings across resources
  const [allBookings, setAllBookings] = useState<ResourceBooking[]>([]);

  const [resourceForm, setResourceForm] = useState({
    name: '',
    type: 'room',
    location: '',
    capacity: '',
    description: '',
    isActive: true,
  });

  const [bookingForm, setBookingForm] = useState({
    resourceId: '',
    date: '',
    startTime: '',
    endTime: '',
    purpose: '',
  });

  const resetResourceForm = () => {
    setResourceForm({ name: '', type: 'room', location: '', capacity: '', description: '', isActive: true });
  };

  const resetBookingForm = () => {
    setBookingForm({ resourceId: '', date: '', startTime: '', endTime: '', purpose: '' });
  };

  const fetchResources = useCallback(async () => {
    try {
      const res = await fetch('/api/resources');
      if (res.ok) {
        const json = await res.json();
        setResources(Array.isArray(json) ? json : (json.data || []));
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الموارد');
    }
  }, []);

  const fetchAllBookings = useCallback(async () => {
    try {
      const res = await fetch('/api/resources/bookings');
      if (res.ok) {
        const json = await res.json();
        setAllBookings(Array.isArray(json) ? json : (json.data || []));
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchResources(), fetchAllBookings()]).then(() => setLoading(false));
  }, [fetchResources, fetchAllBookings]);

  const filtered = resources.filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return r.name.toLowerCase().includes(q) || (r.location && r.location.toLowerCase().includes(q));
  });

  const activeResources = resources.filter((r) => r.isActive);

  const handleSaveResource = async (isEdit: boolean) => {
    if (!resourceForm.name.trim()) return toast.error('اسم المورد مطلوب');
    setSaving(true);
    try {
      const body = {
        ...(isEdit && editingResource ? { id: editingResource.id } : {}),
        name: resourceForm.name.trim(),
        type: resourceForm.type,
        location: resourceForm.location.trim() || null,
        capacity: resourceForm.capacity ? parseInt(resourceForm.capacity, 10) : null,
        description: resourceForm.description.trim() || null,
        isActive: resourceForm.isActive,
      };

      const res = await fetch('/api/resources', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل المورد' : 'تمت إضافة المورد');
        setAddOpen(false);
        setEditOpen(false);
        setEditingResource(null);
        resetResourceForm();
        fetchResources();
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

  const handleDeleteResource = async (id: string) => {
    try {
      const res = await fetch(`/api/resources?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المورد');
        fetchResources();
      } else toast.error('فشل في حذف المورد');
    } catch {
      toast.error('حدث خطأ أثناء حذف المورد');
    }
  };

  const handleSaveBooking = async (isEdit: boolean) => {
    if (!bookingForm.resourceId || !bookingForm.date || !bookingForm.startTime || !bookingForm.endTime) {
      return toast.error('جميع حقول الحجز مطلوبة');
    }
    setSaving(true);
    try {
      const user = getCurrentUser();

      if (isEdit && editingBooking) {
        const res = await fetch('/api/resources/bookings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingBooking.id,
            date: bookingForm.date,
            startTime: bookingForm.startTime,
            endTime: bookingForm.endTime,
            purpose: bookingForm.purpose.trim() || null,
          }),
        });
        if (res.ok) {
          toast.success('تم تعديل الحجز');
          setEditBookingOpen(false);
          setEditingBooking(null);
          resetBookingForm();
          fetchResources();
          fetchAllBookings();
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || 'فشل في تعديل الحجز');
        }
      } else {
        const res = await fetch('/api/resources/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resourceId: bookingForm.resourceId,
            userId: user?.userId || 'unknown',
            userName: user?.displayName || 'مستخدم',
            date: bookingForm.date,
            startTime: bookingForm.startTime,
            endTime: bookingForm.endTime,
            purpose: bookingForm.purpose.trim() || null,
          }),
        });
        if (res.ok) {
          toast.success('تم إنشاء الحجز');
          setBookingOpen(false);
          resetBookingForm();
          fetchResources();
          fetchAllBookings();
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || 'فشل في إنشاء الحجز');
        }
      }
    } catch {
      toast.error('حدث خطأ أثناء حفظ الحجز');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const res = await fetch('/api/resources/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bookingId, status: 'cancelled' }),
      });
      if (res.ok) {
        toast.success('تم إلغاء الحجز');
        fetchResources();
        fetchAllBookings();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في إلغاء الحجز');
      }
    } catch {
      toast.error('حدث خطأ أثناء إلغاء الحجز');
    }
  };

  const openEditResource = (resource: Resource) => {
    setEditingResource(resource);
    setResourceForm({
      name: resource.name,
      type: resource.type,
      location: resource.location || '',
      capacity: resource.capacity?.toString() || '',
      description: resource.description || '',
      isActive: resource.isActive,
    });
    setEditOpen(true);
  };

  const openBookingDialog = (resource?: Resource) => {
    resetBookingForm();
    if (resource) {
      setBookingForm(prev => ({ ...prev, resourceId: resource.id }));
      setSelectedResource(resource);
    }
    setBookingOpen(true);
  };

  const openEditBooking = (booking: ResourceBooking) => {
    setEditingBooking(booking);
    setBookingForm({
      resourceId: booking.resourceId,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      purpose: booking.purpose || '',
    });
    setEditBookingOpen(true);
  };

  const getTypeIcon = (type: string) => {
    const found = RESOURCE_TYPES.find(t => t.value === type);
    return found ? found.icon : HelpCircle;
  };

  const getTypeLabel = (type: string) => {
    const found = RESOURCE_TYPES.find(t => t.value === type);
    return found ? found.label : type;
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
            <Package className="w-7 h-7 text-emerald-600" />
            إدارة الموارد
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة القاعات والمختبرات والأجهزة وحجوزاتها</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => openBookingDialog()}
            variant="outline"
            className="rounded-xl gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          >
            <Calendar className="w-4 h-4" />
            حجز مورد
          </Button>
          <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetResourceForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 rounded-xl gap-2 shadow-md shadow-emerald-200">
                <Plus className="w-4 h-4" />
                إضافة مورد
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إضافة مورد جديد</DialogTitle>
                <DialogDescription className="sr-only">إضافة مورد جديد إلى النظام</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>اسم المورد *</Label>
                  <Input value={resourceForm.name} onChange={(e) => setResourceForm((p) => ({ ...p, name: e.target.value }))} placeholder="أدخل اسم المورد" className="mt-1 rounded-xl" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>النوع</Label>
                    <Select value={resourceForm.type} onValueChange={(v) => setResourceForm((p) => ({ ...p, type: v }))}>
                      <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {RESOURCE_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>الموقع</Label>
                    <div className="relative mt-1">
                      <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input value={resourceForm.location} onChange={(e) => setResourceForm((p) => ({ ...p, location: e.target.value }))} placeholder="الموقع" className="pr-9 rounded-xl" />
                    </div>
                  </div>
                </div>
                <div>
                  <Label>السعة</Label>
                  <div className="relative mt-1">
                    <Users className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input type="number" value={resourceForm.capacity} onChange={(e) => setResourceForm((p) => ({ ...p, capacity: e.target.value }))} placeholder="السعة القصوى" className="pr-9 rounded-xl" />
                  </div>
                </div>
                <div>
                  <Label>الوصف</Label>
                  <Textarea value={resourceForm.description} onChange={(e) => setResourceForm((p) => ({ ...p, description: e.target.value }))} placeholder="وصف المورد" className="mt-1 rounded-xl" rows={3} />
                </div>
                <div className="flex items-center justify-between rounded-xl border p-3">
                  <Label htmlFor="isActive-add" className="text-sm text-gray-700">الحالة: نشط</Label>
                  <Switch id="isActive-add" checked={resourceForm.isActive} onCheckedChange={(checked) => setResourceForm((p) => ({ ...p, isActive: checked }))} />
                </div>
                <Button onClick={() => handleSaveResource(false)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
                  {saving ? 'جارٍ الحفظ...' : 'إضافة المورد'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Edit Resource Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingResource(null); resetResourceForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل المورد</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات المورد المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>اسم المورد *</Label>
              <Input value={resourceForm.name} onChange={(e) => setResourceForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>النوع</Label>
                <Select value={resourceForm.type} onValueChange={(v) => setResourceForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RESOURCE_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الموقع</Label>
                <div className="relative mt-1">
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input value={resourceForm.location} onChange={(e) => setResourceForm((p) => ({ ...p, location: e.target.value }))} className="pr-9 rounded-xl" />
                </div>
              </div>
            </div>
            <div>
              <Label>السعة</Label>
              <div className="relative mt-1">
                <Users className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input type="number" value={resourceForm.capacity} onChange={(e) => setResourceForm((p) => ({ ...p, capacity: e.target.value }))} className="pr-9 rounded-xl" />
              </div>
            </div>
            <div>
              <Label>الوصف</Label>
              <Textarea value={resourceForm.description} onChange={(e) => setResourceForm((p) => ({ ...p, description: e.target.value }))} className="mt-1 rounded-xl" rows={3} />
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <Label htmlFor="isActive-edit" className="text-sm text-gray-700">الحالة: نشط</Label>
              <Switch id="isActive-edit" checked={resourceForm.isActive} onCheckedChange={(checked) => setResourceForm((p) => ({ ...p, isActive: checked }))} />
            </div>
            <Button onClick={() => handleSaveResource(true)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Booking Dialog */}
      <Dialog open={bookingOpen} onOpenChange={(open) => { setBookingOpen(open); if (!open) resetBookingForm(); }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>حجز مورد</DialogTitle>
            <DialogDescription className="sr-only">إنشاء حجز جديد للمورد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>المورد *</Label>
              <Select value={bookingForm.resourceId} onValueChange={(v) => setBookingForm((p) => ({ ...p, resourceId: v }))}>
                <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر المورد" /></SelectTrigger>
                <SelectContent>
                  {activeResources.map(r => (
                    <SelectItem key={r.id} value={r.id}>{r.name} ({getTypeLabel(r.type)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>التاريخ *</Label>
              <Input type="date" value={bookingForm.date} onChange={(e) => setBookingForm((p) => ({ ...p, date: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>وقت البدء *</Label>
                <Input type="time" value={bookingForm.startTime} onChange={(e) => setBookingForm((p) => ({ ...p, startTime: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label>وقت الانتهاء *</Label>
                <Input type="time" value={bookingForm.endTime} onChange={(e) => setBookingForm((p) => ({ ...p, endTime: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
            </div>
            <div>
              <Label>الغرض</Label>
              <Input value={bookingForm.purpose} onChange={(e) => setBookingForm((p) => ({ ...p, purpose: e.target.value }))} placeholder="الغرض من الحجز" className="mt-1 rounded-xl" />
            </div>
            <Button onClick={() => handleSaveBooking(false)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
              {saving ? 'جارٍ الحفظ...' : 'إنشاء الحجز'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Booking Dialog */}
      <Dialog open={editBookingOpen} onOpenChange={(open) => { setEditBookingOpen(open); if (!open) { setEditingBooking(null); resetBookingForm(); } }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل الحجز</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات الحجز المحدد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {editingBooking?.resource && (
              <div className="rounded-xl bg-gray-50 p-3 text-sm">
                <span className="text-gray-500">المورد: </span>
                <span className="font-medium">{editingBooking.resource.name}</span>
              </div>
            )}
            <div>
              <Label>التاريخ *</Label>
              <Input type="date" value={bookingForm.date} onChange={(e) => setBookingForm((p) => ({ ...p, date: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>وقت البدء *</Label>
                <Input type="time" value={bookingForm.startTime} onChange={(e) => setBookingForm((p) => ({ ...p, startTime: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label>وقت الانتهاء *</Label>
                <Input type="time" value={bookingForm.endTime} onChange={(e) => setBookingForm((p) => ({ ...p, endTime: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
            </div>
            <div>
              <Label>الغرض</Label>
              <Input value={bookingForm.purpose} onChange={(e) => setBookingForm((p) => ({ ...p, purpose: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <Button onClick={() => handleSaveBooking(true)} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl">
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
              <div className="p-2.5 bg-white/20 rounded-xl"><Package className="w-5 h-5" /></div>
              <div>
                <p className="text-emerald-100 text-xs">إجمالي الموارد</p>
                <p className="text-2xl font-bold">{resources.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><CheckCircle className="w-5 h-5" /></div>
              <div>
                <p className="text-teal-100 text-xs">الموارد النشطة</p>
                <p className="text-2xl font-bold">{activeResources.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Calendar className="w-5 h-5" /></div>
              <div>
                <p className="text-amber-100 text-xs">الحجوزات المؤكدة</p>
                <p className="text-2xl font-bold">{allBookings.filter(b => b.status === 'confirmed').length}</p>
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
            placeholder="البحث بالاسم أو الموقع..."
            className="pr-9 rounded-xl"
          />
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-gray-100 dark:bg-gray-800 rounded-xl">
            <TabsTrigger value="resources" className="rounded-lg">الموارد</TabsTrigger>
            <TabsTrigger value="bookings" className="rounded-lg">الحجوزات</TabsTrigger>
          </TabsList>

          <TabsContent value="resources" className="mt-4">
            <Card className="border-0 rounded-xl bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/80 dark:bg-gray-800/80 hover:bg-gray-50/80 dark:hover:bg-gray-800/80">
                        <TableHead className="font-semibold">الاسم</TableHead>
                        <TableHead className="font-semibold">النوع</TableHead>
                        <TableHead className="hidden sm:table-cell font-semibold">الموقع</TableHead>
                        <TableHead className="hidden md:table-cell font-semibold">السعة</TableHead>
                        <TableHead className="text-center font-semibold">الحالة</TableHead>
                        <TableHead className="text-center font-semibold">الحجوزات</TableHead>
                        <TableHead className="text-center font-semibold">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-16">
                            <div className="flex flex-col items-center gap-3">
                              <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-2xl">
                                <Package className="w-10 h-10 text-gray-300" />
                              </div>
                              <div className="text-center">
                                <p className="text-gray-500 font-medium">لا توجد موارد</p>
                                <p className="text-gray-400 text-sm mt-1">أضف مورداً جديداً للبدء</p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filtered.map((resource) => {
                          const TypeIcon = getTypeIcon(resource.type);
                          return (
                            <TableRow key={resource.id} className="group hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors">
                              <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                                <div className="flex items-center gap-2">
                                  <TypeIcon className="w-4 h-4 text-emerald-600" />
                                  {resource.name}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-xs">{getTypeLabel(resource.type)}</Badge>
                              </TableCell>
                              <TableCell className="hidden sm:table-cell text-gray-500">{resource.location || '—'}</TableCell>
                              <TableCell className="hidden md:table-cell text-gray-500">{resource.capacity || '—'}</TableCell>
                              <TableCell className="text-center">
                                <Badge className={`text-[10px] border-0 ${resource.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                  {resource.isActive ? 'نشط' : 'غير نشط'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge className="text-[10px] bg-amber-50 text-amber-700 border-0 dark:bg-amber-900 dark:text-amber-300">
                                  {resource.bookings.filter(b => b.status === 'confirmed').length}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                                    onClick={() => openBookingDialog(resource)}
                                    title="حجز"
                                  >
                                    <Calendar className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                                    onClick={() => openEditResource(resource)}
                                    title="تعديل"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                        title="حذف"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>حذف المورد؟</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          سيتم حذف &quot;{resource.name}&quot; وجميع حجوزاته نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteResource(resource.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bookings" className="mt-4">
            <Card className="border-0 rounded-xl bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/80 dark:bg-gray-800/80 hover:bg-gray-50/80 dark:hover:bg-gray-800/80">
                        <TableHead className="font-semibold">المورد</TableHead>
                        <TableHead className="font-semibold">المستخدم</TableHead>
                        <TableHead className="font-semibold">التاريخ</TableHead>
                        <TableHead className="hidden sm:table-cell font-semibold">الوقت</TableHead>
                        <TableHead className="hidden md:table-cell font-semibold">الغرض</TableHead>
                        <TableHead className="text-center font-semibold">الحالة</TableHead>
                        <TableHead className="text-center font-semibold">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allBookings.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-16">
                            <div className="flex flex-col items-center gap-3">
                              <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-2xl">
                                <Calendar className="w-10 h-10 text-gray-300" />
                              </div>
                              <div className="text-center">
                                <p className="text-gray-500 font-medium">لا توجد حجوزات</p>
                                <p className="text-gray-400 text-sm mt-1">أضف حجزاً جديداً للبدء</p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        allBookings.map((booking) => (
                          <TableRow key={booking.id} className="group hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors">
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              {booking.resource?.name || '—'}
                            </TableCell>
                            <TableCell className="text-gray-500">{booking.userName}</TableCell>
                            <TableCell className="text-gray-500" dir="ltr">{booking.date}</TableCell>
                            <TableCell className="hidden sm:table-cell text-gray-500" dir="ltr">
                              {booking.startTime} - {booking.endTime}
                            </TableCell>
                            <TableCell className="hidden md:table-cell text-gray-500">{booking.purpose || '—'}</TableCell>
                            <TableCell className="text-center">
                              <Badge className={`text-[10px] border-0 ${
                                booking.status === 'confirmed'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                              }`}>
                                {booking.status === 'confirmed' ? 'مؤكد' : 'ملغى'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                {booking.status === 'confirmed' && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                                      onClick={() => openEditBooking(booking)}
                                      title="تعديل الحجز"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                          title="إلغاء الحجز"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent dir="rtl">
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>إلغاء الحجز؟</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            سيتم إلغاء حجز &quot;{booking.resource?.name}&quot; بتاريخ {booking.date}.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel className="rounded-xl">تراجع</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleCancelBooking(booking.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">إلغاء الحجز</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                )}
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
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
