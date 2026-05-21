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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import {
  Award, Plus, Trash2, Pencil, Search, FileText, Eye, Download, Layers,
  Star, GraduationCap, ArrowRightLeft, BookOpen, ScrollText, MoreHorizontal,
  FileCheck, Copy,
} from 'lucide-react';
import { toast } from 'sonner';

// ==================== CONSTANTS ====================

const CERT_TYPES = [
  { value: 'appreciation', label: 'شهادة تقدير', icon: Star, color: 'bg-amber-100 text-amber-700' },
  { value: 'excellence', label: 'شهادة تفوق', icon: Award, color: 'bg-emerald-100 text-emerald-700' },
  { value: 'transfer', label: 'شهادة انتقال', icon: ArrowRightLeft, color: 'bg-blue-100 text-blue-700' },
  { value: 'graduation', label: 'شهادة تخرج', icon: GraduationCap, color: 'bg-purple-100 text-purple-700' },
  { value: 'transcript', label: 'كشف درجات', icon: BookOpen, color: 'bg-indigo-100 text-indigo-700' },
  { value: 'other', label: 'أخرى', icon: ScrollText, color: 'bg-gray-100 text-gray-700' },
] as const;

const GRADES = ['الصف السابع', 'الصف الثامن', 'التاسع', 'الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'];
const SEMESTERS = ['النصف الأول', 'النصف الثاني'];
const ACADEMIC_YEARS = ['2024/2025', '2025/2026', '2023/2024'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ==================== INTERFACES ====================

interface Certificate {
  id: string;
  studentId: string | null;
  studentName: string;
  templateId: string | null;
  type: string;
  academicYear: string | null;
  grade: string | null;
  semester: string | null;
  subjects: string | null;
  schoolName: string;
  issueDate: string | null;
  certificateNumber: string | null;
  notes: string | null;
  status: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CertificateTemplate {
  id: string;
  name: string;
  type: string;
  description: string | null;
  config: string;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StudentInfo {
  id: string;
  name: string;
  grade: string | null;
  studentId: string | null;
}

interface SubjectEntry {
  subject: string;
  score: number;
  maxScore: number;
  gradeLabel: string;
}

// ==================== HELPERS ====================

function getTypeInfo(type: string) {
  return CERT_TYPES.find(t => t.value === type) || CERT_TYPES[5];
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'active': return { label: 'فعّالة', color: 'text-green-700', bg: 'bg-green-100' };
    case 'revoked': return { label: 'ملغاة', color: 'text-red-700', bg: 'bg-red-100' };
    case 'draft': return { label: 'مسودة', color: 'text-gray-700', bg: 'bg-gray-100' };
    default: return { label: status, color: 'text-gray-700', bg: 'bg-gray-100' };
  }
}

function parseSubjects(raw: string | null): SubjectEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseTemplateConfig(raw: string): Record<string, unknown> {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

// ==================== MAIN COMPONENT ====================

export default function CertificatesPage() {
  // State
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('certificates');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Dialogs
  const [addCertOpen, setAddCertOpen] = useState(false);
  const [editCertOpen, setEditCertOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);
  const [addTemplateOpen, setAddTemplateOpen] = useState(false);
  const [editTemplateOpen, setEditTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewingTemplate, setPreviewingTemplate] = useState<CertificateTemplate | null>(null);

  // Certificate form
  const [certForm, setCertForm] = useState({
    studentId: '',
    studentName: '',
    templateId: '',
    type: 'appreciation',
    academicYear: '2025/2026',
    grade: '',
    semester: '',
    subjects: [] as SubjectEntry[],
    schoolName: 'مدرسة النور',
    issueDate: new Date().toISOString().split('T')[0],
    certificateNumber: '',
    notes: '',
    status: 'active',
  });

  // Template form
  const [templateForm, setTemplateForm] = useState({
    name: '',
    type: 'appreciation',
    description: '',
    config: '{}',
    isActive: true,
  });

  // Subject entry form
  const [subjectEntry, setSubjectEntry] = useState({ subject: '', score: '', maxScore: '100' });

  const resetCertForm = () => {
    setCertForm({
      studentId: '', studentName: '', templateId: '', type: 'appreciation',
      academicYear: '2025/2026', grade: '', semester: '', subjects: [],
      schoolName: 'مدرسة النور', issueDate: new Date().toISOString().split('T')[0],
      certificateNumber: '', notes: '', status: 'active',
    });
  };

  const resetTemplateForm = () => {
    setTemplateForm({ name: '', type: 'appreciation', description: '', config: '{}', isActive: true });
  };

  // ==================== FETCH ====================

  const fetchCertificates = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterType) params.set('type', filterType);
      if (filterStatus) params.set('status', filterStatus);
      if (searchQuery) params.set('search', searchQuery);
      const res = await fetch(`/api/certificates?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setCertificates(json.data || []);
        setTotal(json.total || 0);
        setTotalPages(json.totalPages || 1);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الشهادات');
    }
  }, [page, filterType, filterStatus, searchQuery]);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/certificates/templates');
      if (res.ok) {
        const json = await res.json();
        setTemplates(json.data || []);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل القوالب');
    }
  }, []);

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
          studentId: (s.studentId || null) as string | null,
        })));
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchCertificates(), fetchTemplates(), fetchStudents()]).then(() => setLoading(false));
  }, [fetchCertificates, fetchTemplates, fetchStudents]);

  // ==================== CERTIFICATE CRUD ====================

  const handleSaveCert = async (isEdit: boolean) => {
    if (!certForm.studentName.trim()) return toast.error('اسم الطالب مطلوب');
    setSaving(true);
    try {
      const body = {
        ...(isEdit && editingCert ? { id: editingCert.id } : {}),
        studentId: certForm.studentId || null,
        studentName: certForm.studentName.trim(),
        templateId: certForm.templateId || null,
        type: certForm.type,
        academicYear: certForm.academicYear || null,
        grade: certForm.grade || null,
        semester: certForm.semester || null,
        subjects: certForm.subjects.length > 0 ? JSON.stringify(certForm.subjects) : null,
        schoolName: certForm.schoolName,
        issueDate: certForm.issueDate || null,
        certificateNumber: certForm.certificateNumber || null,
        notes: certForm.notes || null,
        status: certForm.status,
      };

      let res: Response;
      if (isEdit && editingCert) {
        res = await fetch(`/api/certificates/${editingCert.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/certificates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل الشهادة بنجاح' : 'تم إصدار الشهادة بنجاح');
        setAddCertOpen(false);
        setEditCertOpen(false);
        setEditingCert(null);
        resetCertForm();
        fetchCertificates();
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

  const handleDeleteCert = async (id: string) => {
    try {
      const res = await fetch(`/api/certificates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الشهادة');
        fetchCertificates();
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const handleRevokeCert = async (cert: Certificate) => {
    try {
      const res = await fetch(`/api/certificates/${cert.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: cert.status === 'active' ? 'revoked' : 'active' }),
      });
      if (res.ok) {
        toast.success(cert.status === 'active' ? 'تم إلغاء الشهادة' : 'تم تفعيل الشهادة');
        fetchCertificates();
      } else {
        toast.error('فشل في التحديث');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEditCert = (cert: Certificate) => {
    setEditingCert(cert);
    setCertForm({
      studentId: cert.studentId || '',
      studentName: cert.studentName,
      templateId: cert.templateId || '',
      type: cert.type,
      academicYear: cert.academicYear || '',
      grade: cert.grade || '',
      semester: cert.semester || '',
      subjects: parseSubjects(cert.subjects),
      schoolName: cert.schoolName || 'مدرسة النور',
      issueDate: cert.issueDate || '',
      certificateNumber: cert.certificateNumber || '',
      notes: cert.notes || '',
      status: cert.status,
    });
    setEditCertOpen(true);
  };

  // ==================== TEMPLATE CRUD ====================

  const handleSaveTemplate = async (isEdit: boolean) => {
    if (!templateForm.name.trim()) return toast.error('اسم القالب مطلوب');
    setSaving(true);
    try {
      const body = {
        ...(isEdit && editingTemplate ? { id: editingTemplate.id } : {}),
        name: templateForm.name.trim(),
        type: templateForm.type,
        description: templateForm.description || null,
        config: templateForm.config,
        isActive: templateForm.isActive,
      };

      let res: Response;
      if (isEdit && editingTemplate) {
        res = await fetch('/api/certificates/templates', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/certificates/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(isEdit ? 'تم تعديل القالب بنجاح' : 'تم إنشاء القالب بنجاح');
        setAddTemplateOpen(false);
        setEditTemplateOpen(false);
        setEditingTemplate(null);
        resetTemplateForm();
        fetchTemplates();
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

  const handleDeleteTemplate = async (id: string) => {
    try {
      const res = await fetch(`/api/certificates/templates?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف القالب');
        fetchTemplates();
      } else {
        toast.error('فشل في الحذف');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const handleToggleTemplate = async (template: CertificateTemplate) => {
    try {
      const res = await fetch('/api/certificates/templates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: template.id, isActive: !template.isActive }),
      });
      if (res.ok) {
        toast.success(template.isActive ? 'تم تعطيل القالب' : 'تم تفعيل القالب');
        fetchTemplates();
      } else {
        toast.error('فشل في التحديث');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const openEditTemplate = (template: CertificateTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      type: template.type,
      description: template.description || '',
      config: template.config || '{}',
      isActive: template.isActive,
    });
    setEditTemplateOpen(true);
  };

  const openPreviewTemplate = (template: CertificateTemplate) => {
    setPreviewingTemplate(template);
    setPreviewOpen(true);
  };

  // ==================== SUBJECTS ====================

  const addSubject = () => {
    if (!subjectEntry.subject.trim()) return toast.error('اسم المادة مطلوب');
    const score = parseFloat(subjectEntry.score);
    const maxScore = parseFloat(subjectEntry.maxScore);
    if (isNaN(score) || isNaN(maxScore) || maxScore <= 0) return toast.error('الدرجات غير صالحة');
    const pct = (score / maxScore) * 100;
    let gradeLabel = 'راسب';
    if (pct >= 90) gradeLabel = 'ممتاز';
    else if (pct >= 80) gradeLabel = 'جيد جداً';
    else if (pct >= 70) gradeLabel = 'جيد';
    else if (pct >= 60) gradeLabel = 'مقبول';

    setCertForm(prev => ({
      ...prev,
      subjects: [...prev.subjects, {
        subject: subjectEntry.subject.trim(),
        score, maxScore, gradeLabel,
      }],
    }));
    setSubjectEntry({ subject: '', score: '', maxScore: '100' });
  };

  const removeSubject = (index: number) => {
    setCertForm(prev => ({
      ...prev,
      subjects: prev.subjects.filter((_, i) => i !== index),
    }));
  };

  // ==================== PDF GENERATION ====================

  const handleGeneratePDF = async (cert: Certificate) => {
    try {
      const res = await fetch('/api/certificates/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cert),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `certificate-${cert.studentName}-${cert.type}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('تم إنشاء ملف PDF بنجاح');
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في إنشاء ملف PDF');
      }
    } catch {
      toast.error('حدث خطأ أثناء إنشاء ملف PDF');
    }
  };

  // ==================== STUDENT SELECT ====================

  const handleStudentSelect = (studentName: string) => {
    const student = students.find(s => s.name === studentName);
    if (student) {
      setCertForm(prev => ({
        ...prev,
        studentId: student.id,
        studentName: student.name,
        grade: student.grade || prev.grade,
      }));
    } else {
      setCertForm(prev => ({ ...prev, studentName }));
    }
  };

  // ==================== FILTERED LISTS ====================

  const filteredTemplates = useMemo(() => {
    if (!searchQuery) return templates;
    const q = searchQuery.toLowerCase();
    return templates.filter(t =>
      t.name.toLowerCase().includes(q) || t.type.toLowerCase().includes(q)
    );
  }, [templates, searchQuery]);

  const statsCards = [
    {
      label: 'إجمالي الشهادات',
      value: total,
      icon: FileCheck,
      gradient: 'from-emerald-500 to-emerald-600',
      lightColor: 'text-emerald-100',
    },
    {
      label: 'القوالب',
      value: templates.length,
      icon: Layers,
      gradient: 'from-indigo-500 to-indigo-600',
      lightColor: 'text-indigo-100',
    },
    {
      label: 'شهادات فعّالة',
      value: certificates.filter(c => c.status === 'active').length,
      icon: Award,
      gradient: 'from-amber-500 to-amber-600',
      lightColor: 'text-amber-100',
    },
    {
      label: 'ملغاة',
      value: certificates.filter(c => c.status === 'revoked').length,
      icon: FileText,
      gradient: 'from-red-500 to-red-600',
      lightColor: 'text-red-100',
    },
  ];

  // ==================== LOADING ====================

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

  // ==================== RENDER ====================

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
            <Award className="w-7 h-7 text-indigo-600" />
            الشهادات والقوالب
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إصدار وإدارة الشهادات والقوالب المدرسية</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => { resetCertForm(); setAddCertOpen(true); }}
            className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
          >
            <Plus className="w-4 h-4" />
            إصدار شهادة
          </Button>
          <Button
            onClick={() => { resetTemplateForm(); setAddTemplateOpen(true); }}
            variant="outline"
            className="rounded-xl gap-2"
          >
            <Layers className="w-4 h-4" />
            قالب جديد
          </Button>
        </div>
      </motion.div>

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

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 rounded-xl p-1">
          <TabsTrigger value="certificates" className="rounded-lg gap-1.5">
            <FileCheck className="w-4 h-4" />
            الشهادات
          </TabsTrigger>
          <TabsTrigger value="templates" className="rounded-lg gap-1.5">
            <Layers className="w-4 h-4" />
            القوالب
          </TabsTrigger>
        </TabsList>

        {/* ==================== CERTIFICATES TAB ==================== */}
        <TabsContent value="certificates" className="mt-4 space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث باسم الطالب أو رقم الشهادة..."
                className="pr-9 rounded-xl"
              />
            </div>
            <Select value={filterType} onValueChange={(v) => setFilterType(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-44 rounded-xl"><SelectValue placeholder="نوع الشهادة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأنواع</SelectItem>
                {CERT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-36 rounded-xl"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="active">فعّالة</SelectItem>
                <SelectItem value="revoked">ملغاة</SelectItem>
                <SelectItem value="draft">مسودة</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <Card className="border-0 shadow-sm rounded-xl overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10">
                    <TableRow className="bg-indigo-50/80 hover:bg-indigo-50/80">
                      <TableHead>الطالب</TableHead>
                      <TableHead className="text-center">النوع</TableHead>
                      <TableHead className="hidden md:table-cell">الصف</TableHead>
                      <TableHead className="hidden lg:table-cell">العام</TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                      <TableHead className="hidden lg:table-cell">تاريخ الإصدار</TableHead>
                      <TableHead className="text-center">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {certificates.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-gray-400">
                          <Award className="w-12 h-12 mx-auto mb-3 opacity-30" />
                          <p>لا توجد شهادات</p>
                          <p className="text-xs mt-1">أصدر شهادة جديدة أو قم بتغيير الفلاتر</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      certificates.map((cert) => {
                        const typeInfo = getTypeInfo(cert.type);
                        const statusCfg = getStatusConfig(cert.status);
                        const TypeIcon = typeInfo.icon;
                        return (
                          <motion.tr
                            key={cert.id}
                            variants={itemVariants}
                            className="group hover:bg-gray-50/50 border-b transition-colors"
                          >
                            <TableCell className="font-medium">{cert.studentName}</TableCell>
                            <TableCell className="text-center">
                              <Badge className={`text-[10px] px-2 py-0.5 rounded-md ${typeInfo.color}`}>
                                <TypeIcon className="w-3 h-3 ml-1" />
                                {typeInfo.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell text-gray-500">{cert.grade || '-'}</TableCell>
                            <TableCell className="hidden lg:table-cell text-gray-500">{cert.academicYear || '-'}</TableCell>
                            <TableCell className="text-center">
                              <Badge className={`text-[10px] px-2 py-0.5 rounded-md ${statusCfg.bg} ${statusCfg.color}`}>
                                {statusCfg.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden lg:table-cell text-gray-500 text-sm">{cert.issueDate || '-'}</TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-8 h-8 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                                  onClick={() => handleGeneratePDF(cert)}
                                  title="تحميل PDF"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-8 h-8 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                                  onClick={() => openEditCert(cert)}
                                  title="تعديل"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-8 h-8 text-gray-400 hover:text-amber-600 hover:bg-amber-50"
                                  onClick={() => handleRevokeCert(cert)}
                                  title={cert.status === 'active' ? 'إلغاء' : 'تفعيل'}
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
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
                                      <AlertDialogTitle>حذف الشهادة؟</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        سيتم حذف شهادة {cert.studentName} نهائياً ولا يمكن التراجع عن هذا الإجراء.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeleteCert(cert.id)}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-xl"
              >
                السابق
              </Button>
              <span className="text-sm text-gray-500">
                صفحة {page} من {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-xl"
              >
                التالي
              </Button>
            </div>
          )}
        </TabsContent>

        {/* ==================== TEMPLATES TAB ==================== */}
        <TabsContent value="templates" className="mt-4 space-y-4">
          {/* Search */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في القوالب..."
                className="pr-9 rounded-xl"
              />
            </div>
          </div>

          {/* Templates Grid */}
          {filteredTemplates.length === 0 ? (
            <Card className="border-0 shadow-sm rounded-xl">
              <CardContent className="py-12 text-center text-gray-400">
                <Layers className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد قوالب</p>
                <p className="text-xs mt-1">أنشئ قالباً جديداً للبدء</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTemplates.map((template) => {
                const typeInfo = getTypeInfo(template.type);
                const TypeIcon = typeInfo.icon;
                return (
                  <motion.div key={template.id} variants={itemVariants}>
                    <Card className={`border-0 shadow-sm rounded-xl overflow-hidden ${!template.isActive ? 'opacity-60' : ''}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${typeInfo.color}`}>
                              <TypeIcon className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-sm text-gray-900">{template.name}</h3>
                              <p className="text-xs text-gray-400">{typeInfo.label}</p>
                            </div>
                          </div>
                          <Switch
                            checked={template.isActive}
                            onCheckedChange={() => handleToggleTemplate(template)}
                            className="scale-75"
                          />
                        </div>
                        {template.description && (
                          <p className="text-xs text-gray-500 mb-3 line-clamp-2">{template.description}</p>
                        )}
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs rounded-lg gap-1"
                            onClick={() => openPreviewTemplate(template)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            معاينة
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs rounded-lg gap-1"
                            onClick={() => openEditTemplate(template)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            تعديل
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs rounded-lg text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف القالب؟</AlertDialogTitle>
                                <AlertDialogDescription>
                                  سيتم حذف القالب &quot;{template.name}&quot; نهائياً.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteTemplate(template.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  حذف
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ==================== ADD/EDIT CERTIFICATE DIALOG ==================== */}
      <Dialog open={addCertOpen || editCertOpen} onOpenChange={(open) => {
        if (!open) {
          setAddCertOpen(false);
          setEditCertOpen(false);
          setEditingCert(null);
          resetCertForm();
        }
      }}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editCertOpen ? 'تعديل الشهادة' : 'إصدار شهادة جديدة'}</DialogTitle>
            <DialogDescription className="sr-only">{editCertOpen ? 'تعديل بيانات الشهادة' : 'إصدار شهادة جديدة للطالب'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {/* Student selection */}
            <div>
              <Label>الطالب *</Label>
              <Select value={certForm.studentName} onValueChange={handleStudentSelect}>
                <SelectTrigger className="mt-1 rounded-xl">
                  <SelectValue placeholder="اختر الطالب أو اكتب الاسم" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.name}>
                      {s.name} {s.grade ? `(${s.grade})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!certForm.studentName && (
                <Input
                  className="mt-1 rounded-xl"
                  placeholder="أو اكتب اسم الطالب يدوياً"
                  onChange={(e) => setCertForm(p => ({ ...p, studentName: e.target.value, studentId: '' }))}
                />
              )}
              {certForm.studentId && (
                <p className="text-[10px] text-green-600 mt-1">✓ مرتبط بسجل الطالب</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>نوع الشهادة *</Label>
                <Select value={certForm.type} onValueChange={(v) => setCertForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CERT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>القالب</Label>
                <Select value={certForm.templateId} onValueChange={(v) => setCertForm(p => ({ ...p, templateId: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="بدون قالب" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون قالب</SelectItem>
                    {templates
                      .filter(t => t.isActive && t.type === certForm.type)
                      .map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>الصف</Label>
                <Select value={certForm.grade} onValueChange={(v) => setCertForm(p => ({ ...p, grade: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>العام الدراسي</Label>
                <Select value={certForm.academicYear} onValueChange={(v) => setCertForm(p => ({ ...p, academicYear: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_YEARS.map((y) => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الفصل</Label>
                <Select value={certForm.semester} onValueChange={(v) => setCertForm(p => ({ ...p, semester: v }))}>
                  <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="اختر" /></SelectTrigger>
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
                <Label>تاريخ الإصدار</Label>
                <Input
                  type="date"
                  value={certForm.issueDate}
                  onChange={(e) => setCertForm(p => ({ ...p, issueDate: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label>رقم الشهادة</Label>
                <Input
                  value={certForm.certificateNumber}
                  onChange={(e) => setCertForm(p => ({ ...p, certificateNumber: e.target.value }))}
                  className="mt-1 rounded-xl"
                  placeholder="رقم الشهادة"
                />
              </div>
            </div>

            <div>
              <Label>اسم المدرسة</Label>
              <Input
                value={certForm.schoolName}
                onChange={(e) => setCertForm(p => ({ ...p, schoolName: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>

            {/* Subjects section - for transcripts */}
            {(certForm.type === 'transcript' || certForm.type === 'graduation') && (
              <div className="border rounded-xl p-3 space-y-3 bg-gray-50">
                <Label className="text-sm font-semibold">المواد والدرجات</Label>
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label className="text-xs">المادة</Label>
                    <Input
                      value={subjectEntry.subject}
                      onChange={(e) => setSubjectEntry(p => ({ ...p, subject: e.target.value }))}
                      className="mt-0.5 rounded-lg text-sm"
                      placeholder="اسم المادة"
                    />
                  </div>
                  <div className="w-20">
                    <Label className="text-xs">الدرجة</Label>
                    <Input
                      type="number"
                      value={subjectEntry.score}
                      onChange={(e) => setSubjectEntry(p => ({ ...p, score: e.target.value }))}
                      className="mt-0.5 rounded-lg text-sm"
                    />
                  </div>
                  <div className="w-20">
                    <Label className="text-xs">العظمى</Label>
                    <Input
                      type="number"
                      value={subjectEntry.maxScore}
                      onChange={(e) => setSubjectEntry(p => ({ ...p, maxScore: e.target.value }))}
                      className="mt-0.5 rounded-lg text-sm"
                    />
                  </div>
                  <Button size="sm" onClick={addSubject} className="rounded-lg bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {certForm.subjects.length > 0 && (
                  <div className="space-y-1">
                    {certForm.subjects.map((sub, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs bg-white rounded-lg px-2 py-1.5 border">
                        <span className="flex-1 font-medium">{sub.subject}</span>
                        <span className="text-gray-500">{sub.score}/{sub.maxScore}</span>
                        <Badge className={`text-[9px] px-1.5 py-0 ${
                          sub.gradeLabel === 'ممتاز' ? 'bg-emerald-100 text-emerald-700' :
                          sub.gradeLabel === 'جيد جداً' ? 'bg-blue-100 text-blue-700' :
                          sub.gradeLabel === 'جيد' ? 'bg-amber-100 text-amber-700' :
                          sub.gradeLabel === 'مقبول' ? 'bg-orange-100 text-orange-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {sub.gradeLabel}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 text-red-400 hover:text-red-600"
                          onClick={() => removeSubject(idx)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <Label>ملاحظات</Label>
              <Textarea
                value={certForm.notes}
                onChange={(e) => setCertForm(p => ({ ...p, notes: e.target.value }))}
                rows={2}
                className="mt-1 rounded-xl"
              />
            </div>

            <div>
              <Label>الحالة</Label>
              <Select value={certForm.status} onValueChange={(v) => setCertForm(p => ({ ...p, status: v }))}>
                <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">فعّالة</SelectItem>
                  <SelectItem value="draft">مسودة</SelectItem>
                  <SelectItem value="revoked">ملغاة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={() => handleSaveCert(editCertOpen)}
              disabled={saving}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : editCertOpen ? 'حفظ التعديلات' : 'إصدار الشهادة'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ==================== ADD/EDIT TEMPLATE DIALOG ==================== */}
      <Dialog open={addTemplateOpen || editTemplateOpen} onOpenChange={(open) => {
        if (!open) {
          setAddTemplateOpen(false);
          setEditTemplateOpen(false);
          setEditingTemplate(null);
          resetTemplateForm();
        }
      }}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTemplateOpen ? 'تعديل القالب' : 'إنشاء قالب جديد'}</DialogTitle>
            <DialogDescription className="sr-only">{editTemplateOpen ? 'تعديل بيانات القالب' : 'إنشاء قالب شهادة جديد'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>اسم القالب *</Label>
              <Input
                value={templateForm.name}
                onChange={(e) => setTemplateForm(p => ({ ...p, name: e.target.value }))}
                className="mt-1 rounded-xl"
                placeholder="مثال: شهادة تقدير رسمية"
              />
            </div>
            <div>
              <Label>نوع القالب *</Label>
              <Select value={templateForm.type} onValueChange={(v) => setTemplateForm(p => ({ ...p, type: v }))}>
                <SelectTrigger className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CERT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الوصف</Label>
              <Textarea
                value={templateForm.description}
                onChange={(e) => setTemplateForm(p => ({ ...p, description: e.target.value }))}
                className="mt-1 rounded-xl"
                rows={2}
                placeholder="وصف مختصر للقالب"
              />
            </div>
            <div>
              <Label>إعدادات القالب (JSON)</Label>
              <Textarea
                value={templateForm.config}
                onChange={(e) => setTemplateForm(p => ({ ...p, config: e.target.value }))}
                className="mt-1 rounded-xl font-mono text-xs"
                rows={8}
                placeholder={'{\n  "headerColor": "#4f46e5",\n  "borderStyle": "double",\n  "showLogo": true,\n  "showStamp": true,\n  "fontSize": 14,\n  "showDate": true\n}'}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={templateForm.isActive}
                onCheckedChange={(v) => setTemplateForm(p => ({ ...p, isActive: v }))}
              />
              <Label>القالب فعّال</Label>
            </div>
            <Button
              onClick={() => handleSaveTemplate(editTemplateOpen)}
              disabled={saving}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
            >
              {saving ? 'جارٍ الحفظ...' : editTemplateOpen ? 'حفظ التعديلات' : 'إنشاء القالب'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ==================== TEMPLATE PREVIEW DIALOG ==================== */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>معاينة القالب</DialogTitle>
            <DialogDescription className="sr-only">معاينة تصميم القالب</DialogDescription>
          </DialogHeader>
          {previewingTemplate && (
            <TemplatePreview template={previewingTemplate} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ==================== TEMPLATE PREVIEW COMPONENT ====================

function TemplatePreview({ template }: { template: CertificateTemplate }) {
  const config = parseTemplateConfig(template.config);
  const typeInfo = getTypeInfo(template.type);
  const TypeIcon = typeInfo.icon;

  const headerColor = (config.headerColor as string) || '#4f46e5';
  const borderStyle = (config.borderStyle as string) || 'solid';
  const showLogo = config.showLogo !== false;
  const showStamp = config.showStamp !== false;
  const showDate = config.showDate !== false;
  const fontSize = (config.fontSize as number) || 14;
  const fontFamily = (config.fontFamily as string) || 'NotoSansArabic';
  const bgPattern = (config.bgPattern as string) || 'none';
  const watermark = config.watermark as string | undefined;

  return (
    <div className="space-y-4">
      {/* Preview Card */}
      <div
        className="relative overflow-hidden rounded-2xl bg-white shadow-lg"
        style={{
          border: `3px ${borderStyle} ${headerColor}`,
          minHeight: '400px',
        }}
      >
        {/* Watermark */}
        {watermark && (
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
            <span className="text-6xl font-bold text-gray-900 transform -rotate-30">{watermark}</span>
          </div>
        )}

        {/* Header */}
        <div
          className="text-white text-center py-4 px-6"
          style={{ backgroundColor: headerColor }}
        >
          {showLogo && (
            <div className="w-12 h-12 mx-auto mb-2 bg-white/20 rounded-full flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
          )}
          <h2 className="font-bold text-lg" style={{ fontSize: `${fontSize + 4}px` }}>
            مدرسة النور
          </h2>
          <p className="text-white/80 text-sm mt-1">الجمهورية اليمنية - وزارة التربية والتعليم</p>
        </div>

        {/* Body */}
        <div className="p-8 text-center space-y-4" style={{ fontSize: `${fontSize}px` }}>
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full" style={{ backgroundColor: headerColor + '20', color: headerColor }}>
            <TypeIcon className="w-4 h-4" />
            <span className="font-semibold">{typeInfo.label}</span>
          </div>

          <h3 className="text-xl font-bold text-gray-900" style={{ fontSize: `${fontSize + 6}px` }}>
            يشهد مدير المدرسة بأن الطالب/ة
          </h3>

          <div className="py-2 border-b-2 border-dashed" style={{ borderColor: headerColor }}>
            <span className="text-2xl font-bold" style={{ color: headerColor }}>
              [اسم الطالب]
            </span>
          </div>

          <p className="text-gray-600 leading-relaxed" style={{ fontSize: `${fontSize - 1}px` }}>
            {template.type === 'appreciation' && 'قد أظهر اجتهاداً وتفوقاً في الدراسة ويستحق الشكر والتقدير'}
            {template.type === 'excellence' && 'قد حصل على المركز الأول في الصف ويستحق شهادة التفوق'}
            {template.type === 'transfer' && 'قد أنهى متطلبات الصف الدراسي بنجاح ويسمح بنقله إلى الصف التالي'}
            {template.type === 'graduation' && 'قد أتم بنجاح متطلبات المرحلة الدراسية ويستحق شهادة التخرج'}
            {template.type === 'transcript' && 'فيما يلي كشف درجاته/ا للعام الدراسي المحدد'}
            {template.type === 'other' && 'يستحق هذه الشهادة تقديراً لجهوده'}
          </p>

          {/* Transcript table preview */}
          {template.type === 'transcript' && (
            <div className="overflow-hidden rounded-lg border" style={{ borderColor: headerColor + '40' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: headerColor + '15' }}>
                    <th className="py-2 px-3 text-right font-semibold" style={{ color: headerColor }}>المادة</th>
                    <th className="py-2 px-3 text-center font-semibold" style={{ color: headerColor }}>الدرجة</th>
                    <th className="py-2 px-3 text-center font-semibold" style={{ color: headerColor }}>العظمى</th>
                    <th className="py-2 px-3 text-center font-semibold" style={{ color: headerColor }}>التقدير</th>
                  </tr>
                </thead>
                <tbody>
                  {['الرياضيات', 'العلوم', 'اللغة العربية', 'اللغة الإنجليزية'].map((sub, i) => (
                    <tr key={i} className="border-t" style={{ borderColor: headerColor + '20' }}>
                      <td className="py-1.5 px-3 text-right">{sub}</td>
                      <td className="py-1.5 px-3 text-center">--</td>
                      <td className="py-1.5 px-3 text-center">100</td>
                      <td className="py-1.5 px-3 text-center">--</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Date */}
          {showDate && (
            <p className="text-gray-400 text-sm mt-4">
              تاريخ الإصدار: {new Date().toLocaleDateString('ar-SA')}
            </p>
          )}
        </div>

        {/* Footer / Stamp */}
        {showStamp && (
          <div className="px-8 pb-6 flex justify-between items-end">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full border-4 border-dashed flex items-center justify-center text-xs text-gray-400" style={{ borderColor: headerColor + '40' }}>
                ختم
              </div>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-xs mb-1">توقيع المدير</p>
              <div className="w-32 border-b" style={{ borderColor: headerColor + '60' }} />
            </div>
          </div>
        )}
      </div>

      {/* Config Summary */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-2">
        <h4 className="font-semibold text-sm text-gray-700">ملخص إعدادات القالب</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: headerColor }} />
            <span className="text-gray-500">لون الرأسية: {headerColor}</span>
          </div>
          <div className="text-gray-500">نوع الحدود: {borderStyle}</div>
          <div className="text-gray-500">حجم الخط: {fontSize}px</div>
          <div className="text-gray-500">الخط: {fontFamily}</div>
          <div className="text-gray-500">إظهار الشعار: {showLogo ? 'نعم' : 'لا'}</div>
          <div className="text-gray-500">إظهار الختم: {showStamp ? 'نعم' : 'لا'}</div>
          <div className="text-gray-500">إظهار التاريخ: {showDate ? 'نعم' : 'لا'}</div>
          {watermark && <div className="text-gray-500">علامة مائية: {watermark}</div>}
        </div>
      </div>
    </div>
  );
}
