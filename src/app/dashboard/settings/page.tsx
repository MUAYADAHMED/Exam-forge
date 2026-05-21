'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  School2, Save, Upload, Plus, Pencil, Trash2, Loader2,
  CheckCircle, XCircle, BookOpen, Users, GraduationCap,
  FileText, Palette, Download, Database, Shield, RefreshCw,
  HardDrive, AlertTriangle, Clock, ChevronDown, ChevronLeft,
  Info, Eye, Star, GripVertical, Archive, ImageIcon, Lock,
  Bot, Wifi, WifiOff, Cpu, Zap, TestTube
} from 'lucide-react';
import { toast } from 'sonner';

// ============ CONSTANTS ============
const GRADES = [
  'الصف السابع',
  'الصف الثامن',
  'الأول الثانوي',
  'الثاني الثانوي',
];

const ACADEMIC_YEARS = [
  '2024-2025',
  '2025-2026',
  '2026-2027',
  '2027-2028',
];

const SECTION_TYPES_BY_GRADE: Record<string, string[]> = {
  'الأول الثانوي': ['علمي', 'أدبي'],
  'الثاني الثانوي': ['علمي', 'أدبي'],
};

const DEFAULT_COLORS = ['#10b981', '#22c55e', '#eab308', '#f97316', '#ef4444', '#8b5cf6'];

// ============ TYPES ============
interface GradingScaleEntry {
  id: string;
  minScore: number;
  maxScore: number;
  gradeLabel: string;
  gradeEn?: string | null;
  color?: string | null;
  passMark: boolean;
  orderIndex: number;
}

interface ClassSectionEntry {
  id: string;
  name: string;
  grade: string;
  sectionType?: string | null;
  capacity?: number | null;
  isActive: boolean;
  _count: { students: number };
}

interface CurriculumSubject {
  id: string;
  name: string;
  nameEn?: string | null;
  grades: string;
  isCore: boolean;
  orderIndex: number;
  topics: CurriculumTopic[];
}

interface CurriculumTopic {
  id: string;
  grade: string;
  unit?: string | null;
  title: string;
  description?: string | null;
  orderIndex: number;
}

interface MaterialEntry {
  id: string;
  subjectId?: string | null;
  subject?: { name: string } | null;
  grade?: string | null;
  title: string;
  description?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  createdAt: string;
}

// ============ MAIN PAGE ============
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('basic');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">الإعدادات</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">إدارة إعدادات المدرسة والنظام</p>
      </div>

      {/* Password Change Section - always visible at top */}
      <PasswordChangeSection />

      <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl" className="w-full">
        <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-gray-100 p-1 rounded-xl mb-6">
          <TabsTrigger value="basic" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <School2 className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            المعلومات الأساسية
          </TabsTrigger>
          <TabsTrigger value="grading" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <Star className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            سلم التقدير
          </TabsTrigger>
          <TabsTrigger value="classes" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <Users className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            الفصول والأقسام
          </TabsTrigger>
          <TabsTrigger value="curriculum" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <BookOpen className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            المنهج الدراسي
          </TabsTrigger>
          <TabsTrigger value="materials" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <FileText className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            المواد الإضافية
          </TabsTrigger>
          <TabsTrigger value="ai" className="flex-1 min-w-[120px] data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm py-2.5">
            <Bot className="w-4 h-4 ml-1.5 hidden sm:inline-block" />
            الذكاء الاصطناعي
          </TabsTrigger>
        </TabsList>

        <AnimatePresence mode="wait">
          {activeTab === 'basic' && (
            <motion.div key="basic" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="basic"><BasicInfoTab /></TabsContent>
            </motion.div>
          )}
          {activeTab === 'grading' && (
            <motion.div key="grading" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="grading"><GradingScaleTab /></TabsContent>
            </motion.div>
          )}
          {activeTab === 'classes' && (
            <motion.div key="classes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="classes"><ClassesTab /></TabsContent>
            </motion.div>
          )}
          {activeTab === 'curriculum' && (
            <motion.div key="curriculum" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="curriculum"><CurriculumTab /></TabsContent>
            </motion.div>
          )}
          {activeTab === 'materials' && (
            <motion.div key="materials" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="materials"><MaterialsTab /></TabsContent>
            </motion.div>
          )}
          {activeTab === 'ai' && (
            <motion.div key="ai" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <TabsContent value="ai"><AISettingsTab /></TabsContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Tabs>

      {/* System & Backup section always visible */}
      <SystemBackupSection />
    </div>
  );
}

// ============ PASSWORD CHANGE SECTION ============
function PasswordChangeSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) return toast.error('جميع الحقول مطلوبة');
    if (newPassword.length < 6) return toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    if (newPassword !== confirmPassword) return toast.error('كلمة المرور الجديدة غير متطابقة');
    setChangingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.ok) {
        toast.success('تم تغيير كلمة المرور بنجاح');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في تغيير كلمة المرور');
      }
    } catch { toast.error('حدث خطأ'); }
    finally { setChangingPassword(false); }
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="w-9 h-9 bg-amber-100 dark:bg-amber-900/50 rounded-lg flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          تغيير كلمة المرور
        </CardTitle>
        <CardDescription>تحديث كلمة المرور الخاصة بحسابك</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">كلمة المرور الحالية</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="أدخل كلمة المرور الحالية"
                className="rounded-xl pl-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xs cursor-pointer"
              >
                {showCurrent ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">كلمة المرور الجديدة</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="أدخل كلمة المرور الجديدة"
                className="rounded-xl pl-10"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xs cursor-pointer"
              >
                {showNew ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="أعد إدخال كلمة المرور الجديدة"
                className="rounded-xl pl-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xs cursor-pointer"
              >
                {showConfirm ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
          </div>
        </div>
        <div className="flex justify-start">
          <Button
            onClick={handleChangePassword}
            disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
            className="bg-amber-600 hover:bg-amber-700 rounded-xl gap-2 min-w-[160px]"
          >
            {changingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            تغيير كلمة المرور
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ============ TAB 1: BASIC INFO ============
function BasicInfoTab() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [passPercentage, setPassPercentage] = useState('60');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/school');
      if (res.ok) {
        const data = await res.json();
        setSchoolName(data.schoolName || '');
        setAcademicYear(data.academicYear || '2025-2026');
        setPassPercentage(data.passPercentage || '60');
        setLogoUrl(data.logoUrl || '');
      }
    } catch {
      toast.error('فشل في تحميل الإعدادات');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!schoolName.trim()) {
      toast.error('اسم المدرسة مطلوب');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/settings/school', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolName, academicYear, passPercentage }),
      });
      if (res.ok) {
        toast.success('تم حفظ الإعدادات بنجاح');
        localStorage.setItem('exam-forge-school-name', schoolName);
      } else {
        toast.error('فشل في حفظ الإعدادات');
      }
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!file.type.match(/^image\/(png|jpe?g|webp)$/)) {
      toast.error('يرجى اختيار صورة PNG أو JPG');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة يجب ألا يتجاوز 2 ميجابايت');
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const res = await fetch('/api/settings/logo', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setLogoUrl(data.logoUrl);
        toast.success('تم رفع الشعار بنجاح');
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في رفع الشعار');
      }
    } catch {
      toast.error('حدث خطأ أثناء رفع الشعار');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleLogoUpload(file);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center">
              <School2 className="w-5 h-5 text-emerald-600" />
            </div>
            معلومات المدرسة
          </CardTitle>
          <CardDescription>البيانات الأساسية التي تظهر في الاختبارات والتقارير</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="schoolName">اسم المدرسة</Label>
              <Input
                id="schoolName"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="مثال: مدرسة النور الثانوية"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="academicYear">العام الدراسي</Label>
              <Select value={academicYear} onValueChange={setAcademicYear}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACADEMIC_YEARS.map((y) => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="passPercentage">نسبة النجاح (%)</Label>
              <Input
                id="passPercentage"
                type="number"
                min={0}
                max={100}
                value={passPercentage}
                onChange={(e) => setPassPercentage(e.target.value)}
                className="rounded-xl"
              />
              <p className="text-xs text-gray-400">النسبة المئوية الدنيا للنجاح في الاختبار</p>
            </div>
          </div>

          <div className="flex justify-start">
            <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 rounded-xl gap-2 min-w-[140px]">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              حفظ الإعدادات
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-9 h-9 bg-violet-100 rounded-lg flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-violet-600" />
            </div>
            شعار المدرسة
          </CardTitle>
          <CardDescription>يظهر الشعار في رأس أوراق الاختبارات المطبوعة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              dragOver ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => logoInputRef.current?.click()}
          >
            {logoUrl ? (
              <div className="space-y-3">
                <img src={logoUrl} alt="شعار المدرسة" className="w-24 h-24 mx-auto object-contain rounded-lg" />
                <p className="text-sm text-gray-500">اضغط أو اسحب لاستبدال الشعار</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
                  <Upload className="w-7 h-7 text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">اضغط أو اسحب صورة الشعار هنا</p>
                  <p className="text-xs text-gray-400 mt-1">PNG أو JPG — الحد الأقصى 2 ميجابايت</p>
                </div>
              </div>
            )}
            {uploadingLogo && (
              <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              </div>
            )}
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleLogoUpload(file);
              e.target.value = '';
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

// ============ TAB 2: GRADING SCALE ============
function GradingScaleTab() {
  const [scales, setScales] = useState<GradingScaleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingScale, setEditingScale] = useState<GradingScaleEntry | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formMin, setFormMin] = useState('');
  const [formMax, setFormMax] = useState('');
  const [formLabel, setFormLabel] = useState('');
  const [formLabelEn, setFormLabelEn] = useState('');
  const [formColor, setFormColor] = useState('#10b981');
  const [formPass, setFormPass] = useState(true);
  const [formOrder, setFormOrder] = useState('0');

  const fetchScales = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/grading-scale');
      if (res.ok) setScales(await res.json());
    } catch {
      toast.error('فشل في تحميل سلم التقدير');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchScales(); }, []);

  const resetForm = () => {
    setFormMin('');
    setFormMax('');
    setFormLabel('');
    setFormLabelEn('');
    setFormColor(DEFAULT_COLORS[scales.length % DEFAULT_COLORS.length] || '#10b981');
    setFormPass(true);
    setFormOrder(String(scales.length));
    setEditingScale(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (scale: GradingScaleEntry) => {
    setEditingScale(scale);
    setFormMin(String(scale.minScore));
    setFormMax(String(scale.maxScore));
    setFormLabel(scale.gradeLabel);
    setFormLabelEn(scale.gradeEn || '');
    setFormColor(scale.color || '#10b981');
    setFormPass(scale.passMark);
    setFormOrder(String(scale.orderIndex));
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formMin || !formMax || !formLabel.trim()) {
      toast.error('جميع الحقول مطلوبة');
      return;
    }
    const minVal = parseFloat(formMin);
    const maxVal = parseFloat(formMax);
    if (minVal >= maxVal) {
      toast.error('الحد الأدنى يجب أن يكون أقل من الحد الأقصى');
      return;
    }

    setSaving(true);
    try {
      const url = editingScale ? '/api/settings/grading-scale' : '/api/settings/grading-scale';
      const method = editingScale ? 'PUT' : 'POST';
      const body: Record<string, unknown> = {
        minScore: minVal,
        maxScore: maxVal,
        gradeLabel: formLabel.trim(),
        gradeEn: formLabelEn.trim() || null,
        color: formColor,
        passMark: formPass,
        orderIndex: formOrder,
      };
      if (editingScale) body.id = editingScale.id;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(editingScale ? 'تم تحديث التقدير' : 'تم إضافة التقدير');
        setDialogOpen(false);
        fetchScales();
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في الحفظ');
      }
    } catch {
      toast.error('حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try {
      const res = await fetch(`/api/settings/grading-scale?id=${deleteDialog}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف التقدير');
        setDeleteDialog(null);
        fetchScales();
      }
    } catch {
      toast.error('فشل في الحذف');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  // Calculate total range for the visual bar
  const totalRange = 100;

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="w-9 h-9 bg-amber-100 rounded-lg flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              سلم التقدير
            </CardTitle>
            <CardDescription className="mt-1">تحديد درجات التقدير والألوان المناسبة لكل مستوى</CardDescription>
          </div>
          <Button onClick={openCreate} className="bg-amber-600 hover:bg-amber-700 rounded-xl gap-2">
            <Plus className="w-4 h-4" />
            إضافة تقدير
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Visual grading bar */}
          {scales.length > 0 && (
            <div className="p-4 bg-gray-50 rounded-xl space-y-2">
              <p className="text-xs font-medium text-gray-500 mb-2">معاينة سلم التقدير</p>
              <div className="flex h-10 rounded-lg overflow-hidden" style={{ direction: 'ltr' }}>
                {scales.map((s) => {
                  const width = ((s.maxScore - s.minScore) / totalRange) * 100;
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-center text-white text-xs font-bold transition-all"
                      style={{
                        width: `${width}%`,
                        backgroundColor: s.color || '#6b7280',
                        minWidth: '30px',
                      }}
                      title={`${s.gradeLabel}: ${s.minScore}-${s.maxScore}`}
                    >
                      {s.gradeLabel}
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-gray-400 px-1" style={{ direction: 'ltr' }}>
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          )}

          {/* Grading scale table */}
          <div className="border rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-semibold">#</TableHead>
                  <TableHead className="font-semibold">التقدير</TableHead>
                  <TableHead className="font-semibold">الإنجليزية</TableHead>
                  <TableHead className="font-semibold">النطاق</TableHead>
                  <TableHead className="font-semibold">اللون</TableHead>
                  <TableHead className="font-semibold">النجاح</TableHead>
                  <TableHead className="font-semibold text-left">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-400">
                      لم يتم إضافة سلم تقدير بعد
                    </TableCell>
                  </TableRow>
                ) : (
                  scales.map((s, idx) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{idx + 1}</TableCell>
                      <TableCell>
                        <span className="font-semibold">{s.gradeLabel}</span>
                      </TableCell>
                      <TableCell className="text-gray-500">{s.gradeEn || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {s.minScore}% — {s.maxScore}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-full border border-gray-200"
                            style={{ backgroundColor: s.color || '#6b7280' }}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        {s.passMark ? (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                            <CheckCircle className="w-3 h-3 ml-1" /> ناجح
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                            <XCircle className="w-3 h-3 ml-1" /> راسب
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}>
                            <Pencil className="w-4 h-4 text-gray-500" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteDialog(s.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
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

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingScale ? 'تعديل التقدير' : 'إضافة تقدير جديد'}</DialogTitle>
            <DialogDescription>
              تحديد نطاق الدرجات واللون والتسمية للتقدير
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>الحد الأدنى (%)</Label>
                <Input type="number" min={0} max={100} value={formMin} onChange={(e) => setFormMin(e.target.value)} className="rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>الحد الأقصى (%)</Label>
                <Input type="number" min={0} max={100} value={formMax} onChange={(e) => setFormMax(e.target.value)} className="rounded-xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>التقدير (عربي)</Label>
              <Input value={formLabel} onChange={(e) => setFormLabel(e.target.value)} placeholder="مثال: ممتاز" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>التقدير (إنجليزي) - اختياري</Label>
              <Input value={formLabelEn} onChange={(e) => setFormLabelEn(e.target.value)} placeholder="مثال: Excellent" className="rounded-xl" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>اللون</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formColor}
                  onChange={(e) => setFormColor(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border-0"
                />
                <Input value={formColor} onChange={(e) => setFormColor(e.target.value)} className="rounded-xl font-mono flex-1" dir="ltr" />
                <div className="flex gap-1">
                  {DEFAULT_COLORS.map((c) => (
                    <button
                      key={c}
                      className={`w-7 h-7 rounded-full border-2 transition-all ${formColor === c ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setFormColor(c)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label>درجة النجاح</Label>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${formPass ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formPass ? 'ناجح' : 'راسب'}
                </span>
                <Switch checked={formPass} onCheckedChange={setFormPass} />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">إلغاء</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-amber-600 hover:bg-amber-700 rounded-xl gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {editingScale ? 'تحديث' : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف التقدير</AlertDialogTitle>
            <AlertDialogDescription>هل أنت متأكد من حذف هذا التقدير؟ لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============ TAB 3: CLASSES ============
function ClassesTab() {
  const [classes, setClasses] = useState<ClassSectionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState(GRADES[0]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSectionEntry | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formGrade, setFormGrade] = useState('');
  const [formSectionType, setFormSectionType] = useState('');
  const [formCapacity, setFormCapacity] = useState('');

  const fetchClasses = async (grade?: string) => {
    setLoading(true);
    try {
      const url = grade ? `/api/settings/classes?grade=${encodeURIComponent(grade)}` : '/api/settings/classes';
      const res = await fetch(url);
      if (res.ok) setClasses(await res.json());
    } catch {
      toast.error('فشل في تحميل الفصول');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses(selectedGrade);
  }, [selectedGrade]);

  const resetForm = () => {
    setFormName('');
    setFormGrade(selectedGrade);
    setFormSectionType('');
    setFormCapacity('');
    setEditingClass(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (cls: ClassSectionEntry) => {
    setEditingClass(cls);
    setFormName(cls.name);
    setFormGrade(cls.grade);
    setFormSectionType(cls.sectionType || '');
    setFormCapacity(cls.capacity ? String(cls.capacity) : '');
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formGrade.trim()) {
      toast.error('اسم القسم والصف مطلوبان');
      return;
    }

    setSaving(true);
    try {
      if (editingClass) {
        const res = await fetch(`/api/settings/classes/${editingClass.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName,
            grade: formGrade,
            sectionType: formSectionType || null,
            capacity: formCapacity ? parseInt(formCapacity) : null,
          }),
        });
        if (res.ok) {
          toast.success('تم تحديث القسم');
          setDialogOpen(false);
          fetchClasses(selectedGrade);
        } else {
          const data = await res.json();
          toast.error(data.error || 'فشل في التحديث');
        }
      } else {
        const res = await fetch('/api/settings/classes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName,
            grade: formGrade,
            sectionType: formSectionType || null,
            capacity: formCapacity ? parseInt(formCapacity) : null,
          }),
        });
        if (res.ok) {
          toast.success('تم إضافة القسم');
          setDialogOpen(false);
          fetchClasses(selectedGrade);
        } else {
          const data = await res.json();
          toast.error(data.error || 'فشل في الإضافة');
        }
      }
    } catch {
      toast.error('حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try {
      const res = await fetch(`/api/settings/classes/${deleteDialog}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف القسم');
        setDeleteDialog(null);
        fetchClasses(selectedGrade);
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في الحذف');
      }
    } catch {
      toast.error('فشل في الحذف');
    }
  };

  const sectionTypes = SECTION_TYPES_BY_GRADE[formGrade] || [];

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                الفصول والأقسام
              </CardTitle>
              <CardDescription className="mt-1">إدارة الفصول الدراسية لكل صف</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                <SelectTrigger className="w-[200px] rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2">
                <Plus className="w-4 h-4" />
                إضافة قسم
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold">#</TableHead>
                    <TableHead className="font-semibold">اسم القسم</TableHead>
                    <TableHead className="font-semibold">الصف</TableHead>
                    <TableHead className="font-semibold">الشعبة</TableHead>
                    <TableHead className="font-semibold">السعة</TableHead>
                    <TableHead className="font-semibold">الطلاب</TableHead>
                    <TableHead className="font-semibold">الحالة</TableHead>
                    <TableHead className="font-semibold text-left">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-gray-400">
                        لا توجد أقسام لهذا الصف
                      </TableCell>
                    </TableRow>
                  ) : (
                    classes.map((cls, idx) => (
                      <TableRow key={cls.id}>
                        <TableCell className="font-medium">{idx + 1}</TableCell>
                        <TableCell className="font-semibold">{cls.name}</TableCell>
                        <TableCell className="text-gray-500">{cls.grade}</TableCell>
                        <TableCell>
                          {cls.sectionType ? (
                            <Badge variant="secondary">{cls.sectionType}</Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-gray-500">{cls.capacity || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={cls._count.students > 0 ? 'default' : 'outline'} className={cls._count.students > 0 ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' : ''}>
                            {cls._count.students} طالب
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {cls.isActive ? (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">نشط</Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-500 hover:bg-gray-100">معطل</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 justify-end">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cls)}>
                              <Pencil className="w-4 h-4 text-gray-500" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteDialog(cls.id)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingClass ? 'تعديل القسم' : 'إضافة قسم جديد'}</DialogTitle>
            <DialogDescription>
              تحديد اسم القسم والصف والسعة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>اسم القسم</Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="مثال: أ، ب، ج"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label>الصف</Label>
              <Select value={formGrade} onValueChange={(v) => {
                setFormGrade(v);
                setFormSectionType('');
              }}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {sectionTypes.length > 0 && (
              <div className="space-y-2">
                <Label>الشعبة (اختياري)</Label>
                <Select value={formSectionType} onValueChange={setFormSectionType}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="اختر الشعبة" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectionTypes.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>السعة القصوى (اختياري)</Label>
              <Input
                type="number"
                min={1}
                value={formCapacity}
                onChange={(e) => setFormCapacity(e.target.value)}
                placeholder="مثال: 35"
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">إلغاء</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {editingClass ? 'تحديث' : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف القسم</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد؟ لا يمكن حذف قسم يحتوي على طلاب مسجلين.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============ TAB 4: CURRICULUM ============
function CurriculumTab() {
  const [subjects, setSubjects] = useState<CurriculumSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState(GRADES[0]);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  const fetchCurriculum = async (grade: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/settings/curriculum?grade=${encodeURIComponent(grade)}`);
      if (res.ok) {
        const data = await res.json();
        setSubjects(data);
        if (data.length > 0) setExpandedSubject(data[0].id);
      }
    } catch {
      toast.error('فشل في تحميل المنهج');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurriculum(selectedGrade);
  }, [selectedGrade]);

  // Group topics by unit
  const groupByUnit = (topics: CurriculumTopic[]) => {
    const groups: Record<string, CurriculumTopic[]> = {};
    topics.forEach((t) => {
      const key = t.unit || 'عام';
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });
    return groups;
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="w-9 h-9 bg-teal-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-teal-600" />
                </div>
                المنهج الدراسي
              </CardTitle>
              <CardDescription className="mt-1">المواد والموضوعات الدراسية حسب الصف (ثابتة حسب المنهج الوزاري)</CardDescription>
            </div>
            <Select value={selectedGrade} onValueChange={setSelectedGrade}>
              <SelectTrigger className="w-[200px] rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GRADES.map((g) => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>لا توجد مواد دراسية لهذا الصف بعد</p>
              <p className="text-xs mt-1">يتم تحميل المنهج من قاعدة البيانات</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Subject list */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((subject) => {
                  const isExpanded = expandedSubject === subject.id;
                  const topicGroups = groupByUnit(subject.topics);
                  const topicCount = subject.topics.length;

                  return (
                    <motion.div
                      key={subject.id}
                      layout
                      className={`border rounded-xl overflow-hidden transition-all ${
                        isExpanded ? 'ring-2 ring-teal-200 bg-teal-50/30' : 'bg-white'
                      }`}
                    >
                      <button
                        className="w-full text-right p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors"
                        onClick={() => setExpandedSubject(isExpanded ? null : subject.id)}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isExpanded ? 'bg-teal-200' : 'bg-gray-100'
                        }`}>
                          <BookOpen className={`w-5 h-5 ${isExpanded ? 'text-teal-700' : 'text-gray-500'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-900 dark:text-gray-100">{subject.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{topicCount} موضوع</p>
                        </div>
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 space-y-3 max-h-64 overflow-y-auto">
                              {topicCount === 0 ? (
                                <p className="text-xs text-gray-400 text-center py-4">
                                  لا توجد موضوعات لهذا الصف
                                </p>
                              ) : (
                                Object.entries(topicGroups).map(([unit, topics]) => (
                                  <div key={unit}>
                                    {unit !== 'عام' && (
                                      <p className="text-xs font-semibold text-teal-700 mb-1.5 bg-teal-100 px-2 py-1 rounded-md inline-block">
                                        {unit}
                                      </p>
                                    )}
                                    <div className="space-y-1 mt-1">
                                      {topics.map((topic, tIdx) => (
                                        <div
                                          key={topic.id}
                                          className="flex items-start gap-2 p-2 rounded-lg hover:bg-white/60 transition-colors"
                                        >
                                          <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-500 text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                                            {tIdx + 1}
                                          </span>
                                          <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium text-gray-700">{topic.title}</p>
                                            {topic.description && (
                                              <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-2">{topic.description}</p>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>

              {/* Info note */}
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-xl border border-blue-200">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-blue-700">المنهج الدراسي ثابت حسب الوزارة</p>
                  <p className="text-[11px] text-blue-600 mt-0.5">يمكن استخدام هذه الموضوعات كمرجع عند توليد الأسئلة بالذكاء الاصطناعي</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ TAB 5: SUPPLEMENTARY MATERIALS ============
function MaterialsTab() {
  const [materials, setMaterials] = useState<MaterialEntry[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGrade, setFilterGrade] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadMode, setUploadMode] = useState<'file' | 'text'>('file');

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formGrade, setFormGrade] = useState('');
  const [formTextContent, setFormTextContent] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterGrade) params.set('grade', filterGrade);
      if (filterSubject) params.set('subjectId', filterSubject);
      const res = await fetch(`/api/settings/materials?${params.toString()}`);
      if (res.ok) setMaterials(await res.json());
    } catch {
      toast.error('فشل في تحميل المواد');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch('/api/settings/curriculum');
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.map((s: CurriculumSubject) => ({ id: s.id, name: s.name })));
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchMaterials(); fetchSubjects(); }, [filterGrade, filterSubject]);

  const resetForm = () => {
    setFormTitle('');
    setFormDescription('');
    setFormSubjectId('');
    setFormGrade('');
    setFormTextContent('');
    setFormFile(null);
    setUploadMode('file');
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formTitle.trim()) {
      toast.error('عنوان المادة مطلوب');
      return;
    }

    if (uploadMode === 'text' && !formTextContent.trim()) {
      toast.error('محتوى النص مطلوب');
      return;
    }

    if (uploadMode === 'file' && !formFile) {
      toast.error('يرجى اختيار ملف');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', formTitle.trim());
      if (formDescription) formData.append('description', formDescription.trim());
      if (formSubjectId) formData.append('subjectId', formSubjectId);
      if (formGrade) formData.append('grade', formGrade);
      if (uploadMode === 'file' && formFile) {
        formData.append('file', formFile);
      }
      if (uploadMode === 'text' && formTextContent.trim()) {
        formData.append('textContent', formTextContent.trim());
      }

      const res = await fetch('/api/settings/materials', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        toast.success('تم رفع المادة بنجاح');
        setDialogOpen(false);
        fetchMaterials();
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في رفع المادة');
      }
    } catch {
      toast.error('حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try {
      const res = await fetch(`/api/settings/materials/${deleteDialog}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المادة');
        setDeleteDialog(null);
        fetchMaterials();
      }
    } catch {
      toast.error('فشل في الحذف');
    }
  };

  const getFileIcon = (fileType?: string | null) => {
    switch (fileType) {
      case 'pdf': return '📕';
      case 'docx': return '📘';
      case 'txt': return '📄';
      default: return '📝';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('ar-YE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="w-9 h-9 bg-rose-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-rose-600" />
                </div>
                المواد الإضافية
              </CardTitle>
              <CardDescription className="mt-1">مواد مرجعية إضافية لتوليد الأسئلة بالذكاء الاصطناعي</CardDescription>
            </div>
            <Button onClick={openCreate} className="bg-rose-600 hover:bg-rose-700 rounded-xl gap-2">
              <Plus className="w-4 h-4" />
              رفع مادة جديدة
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* AI Note */}
          <div className="flex items-start gap-3 p-3 bg-violet-50 rounded-xl border border-violet-200">
            <Archive className="w-5 h-5 text-violet-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-violet-700">
              هذه المواد تُستخدم كمرجع إضافي لتوليد الأسئلة بالذكاء الاصطناعي. يمكنك رفع ملفات PDF أو DOCX أو لصق نص مباشرة.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <Select value={filterGrade} onValueChange={(v) => setFilterGrade(v === '__all__' ? '' : v)}>
              <SelectTrigger className="w-[180px] rounded-xl">
                <SelectValue placeholder="جميع الصفوف" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">جميع الصفوف</SelectItem>
                {GRADES.map((g) => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterSubject} onValueChange={(v) => setFilterSubject(v === '__all__' ? '' : v)}>
              <SelectTrigger className="w-[180px] rounded-xl">
                <SelectValue placeholder="جميع المواد" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">جميع المواد</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Materials list */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : materials.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>لا توجد مواد مرفوعة بعد</p>
              <p className="text-xs mt-1">اضغط على &quot;رفع مادة جديدة&quot; لإضافة مواد</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {materials.map((mat) => (
                <div key={mat.id} className="border rounded-xl p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-lg flex-shrink-0">
                      {mat.fileUrl ? getFileIcon(mat.fileType) : '📝'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-900 dark:text-gray-100">{mat.title}</p>
                      {mat.description && (
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{mat.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {mat.grade && (
                          <Badge variant="secondary" className="text-[10px]">{mat.grade}</Badge>
                        )}
                        {mat.subject && (
                          <Badge variant="outline" className="text-[10px]">{mat.subject.name}</Badge>
                        )}
                        {mat.fileName && (
                          <span className="text-[10px] text-gray-400">{mat.fileName}</span>
                        )}
                        <span className="text-[10px] text-gray-400">{formatDate(mat.createdAt)}</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 flex-shrink-0"
                      onClick={() => setDeleteDialog(mat.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle>رفع مادة جديدة</DialogTitle>
            <DialogDescription>إضافة مادة مرجعية لتوليد الأسئلة</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>عنوان المادة</Label>
              <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="مثال: ملخص الفصل الثالث" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>الوصف (اختياري)</Label>
              <Textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="وصف مختصر للمحتوى" className="rounded-xl min-h-[60px]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>الصف</Label>
                <Select value={formGrade} onValueChange={setFormGrade}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="اختر الصف" />
                  </SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>المادة</Label>
                <Select value={formSubjectId} onValueChange={setFormSubjectId}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="اختر المادة" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Upload mode toggle */}
            <div className="space-y-3">
              <Label>طريقة الإدخال</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={uploadMode === 'file' ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-lg gap-1.5"
                  onClick={() => setUploadMode('file')}
                >
                  <Upload className="w-3.5 h-3.5" />
                  رفع ملف
                </Button>
                <Button
                  type="button"
                  variant={uploadMode === 'text' ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-lg gap-1.5"
                  onClick={() => setUploadMode('text')}
                >
                  <FileText className="w-3.5 h-3.5" />
                  لصق نص
                </Button>
              </div>
            </div>

            {uploadMode === 'file' ? (
              <div
                className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {formFile ? (
                  <div className="space-y-2">
                    <div className="text-3xl">{getFileIcon(formFile.name.split('.').pop())}</div>
                    <p className="text-sm font-medium text-gray-700">{formFile.name}</p>
                    <p className="text-xs text-gray-400">{(formFile.size / 1024).toFixed(1)} KB</p>
                    <p className="text-xs text-gray-400">اضغط لتغيير الملف</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-8 h-8 mx-auto text-gray-400" />
                    <p className="text-sm text-gray-500">اضغط لاختيار ملف</p>
                    <p className="text-xs text-gray-400">PDF, DOCX, TXT</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setFormFile(file);
                    e.target.value = '';
                  }}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>النص المرجعي</Label>
                <Textarea
                  value={formTextContent}
                  onChange={(e) => setFormTextContent(e.target.value)}
                  placeholder="الصق المحتوى النصي هنا..."
                  className="rounded-xl min-h-[150px] text-sm"
                />
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">إلغاء</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-rose-600 hover:bg-rose-700 rounded-xl gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              رفع المادة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف المادة</AlertDialogTitle>
            <AlertDialogDescription>هل أنت متأكد من حذف هذه المادة؟ سيتم حذف الملف أيضاً.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============ SYSTEM & BACKUP SECTION ============
function SystemBackupSection() {
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreData, setRestoreData] = useState<Record<string, unknown> | null>(null);
  const [restorePreview, setRestorePreview] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      const res = await fetch('/api/system/backup', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `exam-forge-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('تم تصدير النسخة الاحتياطية بنجاح');
      } else {
        toast.error('فشل في إنشاء النسخة الاحتياطية');
      }
    } catch {
      toast.error('حدث خطأ أثناء التصدير');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      toast.error('يرجى اختيار ملف JSON');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.questionBanks || !data.questions || !data.exams) {
          toast.error('ملف النسخة الاحتياطية غير صالح');
          return;
        }
        setRestoreData(data);
        setRestorePreview(true);
        toast.success('تم تحليل الملف بنجاح');
      } catch {
        toast.error('فشل في قراءة الملف');
      }
    };
    reader.readAsText(file);
  };

  const handleRestore = async () => {
    if (!restoreData) return;
    setRestoreLoading(true);
    try {
      const res = await fetch('/api/system/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(restoreData),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success('تمت استعادة البيانات بنجاح!');
        setRestorePreview(false);
        setRestoreData(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setTimeout(() => window.location.reload(), 2000);
      } else {
        toast.error(result.error || 'فشل في استعادة البيانات');
      }
    } catch {
      toast.error('حدث خطأ أثناء الاستعادة');
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleResetDatabase = async () => {
    setResetConfirm(false);
    try {
      toast.info('جاري إعادة تعيين قاعدة البيانات...');
      const emptyData: Record<string, unknown[]> = {
        questionBanks: [], questions: [], exams: [],
        examModels: [], examQuestions: [], students: [],
        answerSheets: [], results: [],
      };
      const res = await fetch('/api/system/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emptyData),
      });
      if (res.ok) {
        toast.success('تم إعادة تعيين قاعدة البيانات');
        setTimeout(() => window.location.reload(), 2000);
      }
    } catch {
      toast.error('فشل في إعادة التعيين');
    }
  };

  const getBackupSummary = (data: Record<string, unknown>) => {
    const d = data as Record<string, unknown[]>;
    return {
      banks: d.questionBanks?.length || 0,
      questions: d.questions?.length || 0,
      exams: d.exams?.length || 0,
      models: d.examModels?.length || 0,
      students: d.students?.length || 0,
      results: d.results?.length || 0,
    };
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="w-9 h-9 bg-indigo-100 rounded-lg flex items-center justify-center">
                <Download className="w-5 h-5 text-indigo-600" />
              </div>
              النسخ الاحتياطي والاستعادة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Backup */}
            <div className="space-y-3">
              <p className="text-sm text-gray-500">إنشاء نسخة احتياطية كاملة من قاعدة البيانات بتنسيق JSON.</p>
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-200">
                <Shield className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <p className="text-xs text-blue-700">يُنصح بأخذ نسخة احتياطية قبل أي تعديل جوهري أو قبل فصل دراسي جديد.</p>
              </div>
              <Button onClick={handleBackup} disabled={backupLoading} className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl gap-2">
                {backupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                تصدير نسخة احتياطية
              </Button>
            </div>

            <Separator />

            {/* Restore */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">استعادة البيانات</h3>
              <p className="text-sm text-gray-500">تحميل ملف نسخة احتياطية لاستعادة جميع البيانات.</p>
              <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <p className="text-xs text-amber-700">سيتم حذف جميع البيانات الحالية قبل الاستعادة.</p>
              </div>
              <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="rounded-xl gap-2 border-amber-300 text-amber-700 hover:bg-amber-50">
                <Upload className="w-4 h-4" />
                اختيار ملف النسخة الاحتياطية
              </Button>

              {restorePreview && restoreData && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="border-2 border-dashed border-amber-300 rounded-xl p-4 bg-amber-50/50">
                  <h4 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
                    <HardDrive className="w-4 h-4" />
                    معاينة محتوى النسخة
                  </h4>
                  {(() => {
                    const summary = getBackupSummary(restoreData);
                    return (
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                        {[
                          { label: 'بنوك الأسئلة', value: summary.banks },
                          { label: 'الأسئلة', value: summary.questions },
                          { label: 'الاختبارات', value: summary.exams },
                          { label: 'النماذج', value: summary.models },
                          { label: 'الطلاب', value: summary.students },
                          { label: 'النتائج', value: summary.results },
                        ].map((item) => (
                          <div key={item.label} className="text-center p-2 bg-white rounded-lg border">
                            <div className="text-lg font-bold text-amber-700">{item.value}</div>
                            <div className="text-[10px] text-gray-500">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                  <div className="flex gap-2">
                    <Button onClick={handleRestore} disabled={restoreLoading} className="bg-amber-600 hover:bg-amber-700 rounded-xl gap-2">
                      {restoreLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      تأكيد الاستعادة
                    </Button>
                    <Button variant="outline" onClick={() => { setRestorePreview(false); setRestoreData(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="rounded-xl">
                      إلغاء
                    </Button>
                  </div>
                </motion.div>
              )}
            </div>

            <Separator />

            {/* Danger Zone */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm text-red-600">منطقة الخطر</h3>
              <p className="text-sm text-gray-500">إعادة تعيين قاعدة البيانات تحذف جميع البيانات نهائياً.</p>
              {!resetConfirm ? (
                <Button variant="outline" onClick={() => setResetConfirm(true)} className="rounded-xl gap-2 border-red-300 text-red-600 hover:bg-red-50">
                  <Trash2 className="w-4 h-4" />
                  إعادة تعيين قاعدة البيانات
                </Button>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-red-50 rounded-xl border-2 border-red-400">
                  <p className="text-sm font-semibold text-red-800">هل أنت متأكد؟ سيتم حذف جميع البيانات!</p>
                  <Button onClick={handleResetDatabase} className="bg-red-600 hover:bg-red-700 rounded-xl gap-2 flex-shrink-0">
                    <Trash2 className="w-4 h-4" />
                    نعم، احذف الكل
                  </Button>
                  <Button variant="outline" onClick={() => setResetConfirm(false)} className="rounded-xl">إلغاء</Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* System Info */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
                <Database className="w-5 h-5 text-gray-600" />
              </div>
              معلومات النظام
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'الإصدار', value: '3.0', icon: Shield },
                { label: 'الإطار', value: 'Next.js 16', icon: HardDrive },
                { label: 'قاعدة البيانات', value: 'SQLite', icon: Database },
                { label: 'اللغة', value: 'العربية RTL', icon: Clock },
              ].map((item) => (
                <div key={item.label} className="text-center p-3 bg-gray-50 rounded-xl">
                  <item.icon className="w-4 h-4 mx-auto text-gray-400 mb-1" />
                  <div className="text-xs text-gray-400">{item.label}</div>
                  <div className="font-bold text-sm text-gray-700">{item.value}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// ============ TAB 6: AI SETTINGS ============
function AISettingsTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [provider, setProvider] = useState('zai');
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3');
  const [googleApiKey, setGoogleApiKey] = useState('');
  const [googleModel, setGoogleModel] = useState('gemini-2.0-flash');
  const [ollamaStatus, setOllamaStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [testResult, setTestResult] = useState<{ success: boolean; response?: string; error?: string } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/settings');
      if (res.ok) {
        const data = await res.json();
        setProvider(data.settings?.provider || 'zai');
        setOllamaBaseUrl(data.settings?.ollamaBaseUrl || 'http://localhost:11434');
        setOllamaModel(data.settings?.ollamaModel || 'llama3');
        setGoogleApiKey(data.settings?.googleApiKey || '');
        setGoogleModel(data.settings?.googleModel || 'gemini-2.0-flash');
        setOllamaStatus(data.ollamaStatus === 'connected' ? 'connected' : 'disconnected');
        setOllamaModels(data.ollamaModels || []);
      }
    } catch {
      toast.error('فشل في تحميل إعدادات الذكاء الاصطناعي');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: Record<string, string> = { provider };
      if (provider === 'ollama') {
        body.ollamaBaseUrl = ollamaBaseUrl;
        body.ollamaModel = ollamaModel;
      }
      if (provider === 'google') {
        if (googleApiKey) body.googleApiKey = googleApiKey;
        body.googleModel = googleModel;
      }
      const res = await fetch('/api/ai/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('تم حفظ إعدادات الذكاء الاصطناعي بنجاح');
        if (data.ollamaStatus) {
          setOllamaStatus(data.ollamaStatus === 'connected' ? 'connected' : 'disconnected');
          setOllamaModels(data.ollamaModels || []);
        }
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في حفظ الإعدادات');
      }
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const body: Record<string, string> = { provider };
      if (provider === 'ollama') {
        body.ollamaBaseUrl = ollamaBaseUrl;
        body.ollamaModel = ollamaModel;
      }
      if (provider === 'google') {
        body.googleApiKey = googleApiKey;
        body.googleModel = googleModel;
      }
      const res = await fetch('/api/ai/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        setTestResult({ success: data.success, response: data.response, error: data.error });
        if (data.success) {
          toast.success('الاتصال بالذكاء الاصطناعي ناجح!');
        } else {
          toast.error(`فشل الاتصال: ${data.error}`);
        }
      }
    } catch (error: any) {
      setTestResult({ success: false, error: error.message });
      toast.error('فشل اختبار الاتصال');
    } finally {
      setTesting(false);
    }
  };

  const handleRefreshOllama = async () => {
    setOllamaStatus('checking');
    try {
      const res = await fetch(ollamaBaseUrl + '/api/tags', { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        setOllamaModels((data.models || []).map((m: any) => m.name || m.model || m));
        setOllamaStatus('connected');
        toast.success('تم الاتصال بـ Ollama بنجاح');
      } else {
        setOllamaStatus('disconnected');
        toast.error('فشل الاتصال بـ Ollama');
      }
    } catch {
      setOllamaStatus('disconnected');
      toast.error('لا يمكن الاتصال بـ Ollama. تأكد من تشغيله على جهازك');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Provider Selection */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-9 h-9 bg-purple-100 dark:bg-purple-900/50 rounded-lg flex items-center justify-center">
              <Bot className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            مزود الذكاء الاصطناعي
          </CardTitle>
          <CardDescription>اختر مصدر الذكاء الاصطناعي لتوليد الأسئلة والمساعد الذكي</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Provider Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setProvider('ollama')}
              className={`relative flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all ${
                provider === 'ollama'
                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 ring-2 ring-emerald-300'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-emerald-300'
              }`}
            >
              <Cpu className={`w-8 h-8 ${provider === 'ollama' ? 'text-emerald-600' : 'text-gray-400'}`} />
              <div className="text-center">
                <p className={`font-bold text-sm ${provider === 'ollama' ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-600 dark:text-gray-300'}`}>Ollama (محلي)</p>
                <p className="text-[10px] text-gray-400 mt-1">يعمل على جهازك - بدون إنترنت</p>
              </div>
              {provider === 'ollama' && <CheckCircle className="w-5 h-5 text-emerald-500 absolute top-2 left-2" />}
              <div className="flex items-center gap-1 mt-1">
                {ollamaStatus === 'connected' ? (
                  <Badge className="bg-emerald-100 text-emerald-700 text-[10px]"><Wifi className="w-3 h-3 ml-1" />متصل</Badge>
                ) : ollamaStatus === 'disconnected' ? (
                  <Badge className="bg-red-100 text-red-700 text-[10px]"><WifiOff className="w-3 h-3 ml-1" />غير متصل</Badge>
                ) : (
                  <Badge className="bg-gray-100 text-gray-500 text-[10px]"><Loader2 className="w-3 h-3 ml-1 animate-spin" />تحقق...</Badge>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setProvider('google')}
              className={`relative flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all ${
                provider === 'google'
                  ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/30 ring-2 ring-blue-300'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-blue-300'
              }`}
            >
              <Zap className={`w-8 h-8 ${provider === 'google' ? 'text-blue-600' : 'text-gray-400'}`} />
              <div className="text-center">
                <p className={`font-bold text-sm ${provider === 'google' ? 'text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'}`}>Google Gemini</p>
                <p className="text-[10px] text-gray-400 mt-1">سحابي - يحتاج مفتاح API</p>
              </div>
              {provider === 'google' && <CheckCircle className="w-5 h-5 text-blue-500 absolute top-2 left-2" />}
            </button>

            <button
              type="button"
              onClick={() => setProvider('zai')}
              className={`relative flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all ${
                provider === 'zai'
                  ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 ring-2 ring-indigo-300'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-indigo-300'
              }`}
            >
              <Bot className={`w-8 h-8 ${provider === 'zai' ? 'text-indigo-600' : 'text-gray-400'}`} />
              <div className="text-center">
                <p className={`font-bold text-sm ${provider === 'zai' ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300'}`}>ZAI (افتراضي)</p>
                <p className="text-[10px] text-gray-400 mt-1">سحابي - لا يحتاج إعداد</p>
              </div>
              {provider === 'zai' && <CheckCircle className="w-5 h-5 text-indigo-500 absolute top-2 left-2" />}
            </button>
          </div>

          {/* Ollama Settings */}
          {provider === 'ollama' && (
            <Card className="bg-gray-50 dark:bg-gray-800/50">
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-200">إعدادات Ollama</h3>
                  <Button variant="outline" size="sm" onClick={handleRefreshOllama} className="rounded-lg gap-1 text-xs">
                    <RefreshCw className="w-3 h-3" />
                    إعادة الاتصال
                  </Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>عنوان الخادم</Label>
                    <Input
                      value={ollamaBaseUrl}
                      onChange={(e) => setOllamaBaseUrl(e.target.value)}
                      placeholder="http://localhost:11434"
                      className="rounded-xl"
                      dir="ltr"
                    />
                    <p className="text-[10px] text-gray-400">العنوان الافتراضي عند تشغيل Ollama محلياً</p>
                  </div>
                  <div className="space-y-2">
                    <Label>النموذج</Label>
                    {ollamaModels.length > 0 ? (
                      <Select value={ollamaModel} onValueChange={setOllamaModel}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ollamaModels.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        value={ollamaModel}
                        onChange={(e) => setOllamaModel(e.target.value)}
                        placeholder="llama3"
                        className="rounded-xl"
                        dir="ltr"
                      />
                    )}
                    <p className="text-[10px] text-gray-400">النماذج المتاحة: {ollamaModels.length > 0 ? ollamaModels.join(', ') : 'لم يتم اكتشاف نماذج'}</p>
                  </div>
                </div>
                {ollamaStatus === 'disconnected' && (
                  <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-700 dark:text-amber-300">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Ollama غير متصل</p>
                        <p className="text-xs mt-1">لتشغيل Ollama: ثبّته من ollama.com ثم شغّل &quot;ollama serve&quot; في الطرفية وتأكد من تحميل نموذج مثل &quot;ollama pull llama3&quot;</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Google AI Settings */}
          {provider === 'google' && (
            <Card className="bg-gray-50 dark:bg-gray-800/50">
              <CardContent className="pt-6 space-y-4">
                <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-200 mb-2">إعدادات Google AI</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>مفتاح API</Label>
                    <Input
                      type="password"
                      value={googleApiKey}
                      onChange={(e) => setGoogleApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="rounded-xl"
                      dir="ltr"
                    />
                    <p className="text-[10px] text-gray-400">احصل عليه من Google AI Studio</p>
                  </div>
                  <div className="space-y-2">
                    <Label>النموذج</Label>
                    <Select value={googleModel} onValueChange={setGoogleModel}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash</SelectItem>
                        <SelectItem value="gemini-2.0-flash-lite">Gemini 2.0 Flash Lite</SelectItem>
                        <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro</SelectItem>
                        <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ZAI Info */}
          {provider === 'zai' && (
            <Card className="bg-gray-50 dark:bg-gray-800/50">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-gray-700 dark:text-gray-200">ZAI - الخدمة الافتراضية</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">لا يحتاج أي إعداد إضافي. يعمل تلقائياً عند اختياره. هذا هو الخيار الأسهل والأسرع للبدء.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button onClick={handleSave} disabled={saving} className="bg-purple-600 hover:bg-purple-700 rounded-xl gap-2 min-w-[140px]">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              حفظ الإعدادات
            </Button>
            <Button onClick={handleTest} disabled={testing} variant="outline" className="rounded-xl gap-2">
              {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <TestTube className="w-4 h-4" />}
              اختبار الاتصال
            </Button>
          </div>

          {/* Test Result */}
          {testResult && (
            <div className={`rounded-xl p-4 text-sm ${testResult.success ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-emerald-700 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-950/30 border border-red-200 text-red-700 dark:text-red-300'}`}>
              <div className="flex items-start gap-2">
                {testResult.success ? <CheckCircle className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
                <div>
                  <p className="font-semibold">{testResult.success ? 'الاتصال ناجح!' : 'فشل الاتصال'}</p>
                  {testResult.response && <p className="text-xs mt-1 opacity-80">الرد: {testResult.response}</p>}
                  {testResult.error && <p className="text-xs mt-1 opacity-80">الخطأ: {testResult.error}</p>}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
