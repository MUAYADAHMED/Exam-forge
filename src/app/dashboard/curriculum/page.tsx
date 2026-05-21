'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BookOpen, Plus, Pencil, Trash2, FileText,
  ChevronDown, ChevronRight, GraduationCap, Loader2,
  Upload, Download, Eye, X, FileUp, Search, BookMarked,
} from 'lucide-react';
import { toast } from 'sonner';

// ── Constants ──────────────────────────────────────────────────
const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

// ── Types ──────────────────────────────────────────────────────
interface Subject {
  id: string;
  name: string;
  nameEn?: string | null;
  grades: string;
  isCore: boolean;
}

interface Curriculum {
  id: string;
  subjectId: string;
  subject: { id: string; name: string; nameEn?: string | null };
  grade: string;
  title: string;
  description: string | null;
  pdfUrl: string;
  pdfFileName: string;
  fileSize: number | null;
  uploadedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Helpers ────────────────────────────────────────────────────
function formatFileSize(bytes: number | null): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ── Main Component ─────────────────────────────────────────────
export default function CurriculumPage() {
  // Filters
  const [selectedGrade, setSelectedGrade] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Data
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingCurricula, setLoadingCurricula] = useState(false);

  // Dialog states
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCurriculum, setEditingCurriculum] = useState<Curriculum | null>(null);

  // Form state
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formGrade, setFormGrade] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [formFilePreview, setFormFilePreview] = useState<string>('');
  const [saving, setUploading] = useState(false);

  // View dialog
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingPdf, setViewingPdf] = useState<Curriculum | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [editFile, setEditFile] = useState<File | null>(null);

  // ── Fetch subjects for a specific grade ──
  const fetchSubjectsForGrade = useCallback(async (grade: string) => {
    if (!grade) {
      setSubjects([]);
      return;
    }
    setLoadingSubjects(true);
    try {
      const res = await fetch(`/api/subjects?grade=${encodeURIComponent(grade)}`);
      if (res.ok) {
        const data: Subject[] = await res.json();
        setSubjects(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('خطأ في تحميل المواد');
    } finally {
      setLoadingSubjects(false);
    }
  }, []);

  // ── Fetch subjects for page-level filter ──
  const fetchSubjects = useCallback(async () => {
    await fetchSubjectsForGrade(selectedGrade);
  }, [selectedGrade, fetchSubjectsForGrade]);

  // ── Fetch curricula ──
  const fetchCurricula = useCallback(async () => {
    setLoadingCurricula(true);
    try {
      const params = new URLSearchParams();
      if (selectedGrade) params.set('grade', selectedGrade);
      const res = await fetch(`/api/subject-curriculum?${params}`);
      if (res.ok) {
        const data = await res.json();
        setCurricula(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('خطأ في تحميل المناهج');
    } finally {
      setLoadingCurricula(false);
    }
  }, [selectedGrade]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  useEffect(() => {
    fetchCurricula();
  }, [fetchCurricula]);

  // ── Filtered curricula by search ──
  const filteredCurricula = curricula.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.subject.name.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.pdfFileName.toLowerCase().includes(q)
    );
  });

  // ── Upload new curriculum ──
  const openUploadDialog = () => {
    setFormSubjectId('');
    setFormGrade(selectedGrade);
    setFormTitle('');
    setFormDescription('');
    setFormFile(null);
    setFormFilePreview('');
    setUploadDialogOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('يجب أن يكون الملف بصيغة PDF');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('حجم الملف يجب ألا يتجاوز 50 ميجابايت');
      return;
    }
    if (!isEdit) {
      setFormFile(file);
      setFormFilePreview(file.name);
    } else {
      setEditFile(file);
    }
  };

  const handleUpload = async () => {
    if (!formSubjectId) {
      toast.error('يرجى اختيار المادة');
      return;
    }
    if (!formGrade) {
      toast.error('يرجى اختيار الصف');
      return;
    }
    if (!formFile) {
      toast.error('يرجى اختيار ملف PDF');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', formFile);
      formData.append('subjectId', formSubjectId);
      formData.append('grade', formGrade);
      formData.append('title', formTitle || '');
      formData.append('description', formDescription || '');

      const res = await fetch('/api/subject-curriculum', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        toast.success('تم رفع المنهج بنجاح');
        setUploadDialogOpen(false);
        fetchCurricula();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    } finally {
      setUploading(false);
    }
  };

  // ── Edit curriculum ──
  const openEditDialog = (curriculum: Curriculum) => {
    setEditingCurriculum(curriculum);
    setFormSubjectId(curriculum.subjectId);
    setFormGrade(curriculum.grade);
    setFormTitle(curriculum.title);
    setFormDescription(curriculum.description || '');
    setEditFile(null);
    setEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingCurriculum) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('id', editingCurriculum.id);
      formData.append('title', formTitle || '');
      formData.append('description', formDescription || '');
      if (editFile) {
        formData.append('file', editFile);
      }

      const res = await fetch('/api/subject-curriculum', {
        method: 'PUT',
        body: formData,
      });

      if (res.ok) {
        toast.success('تم تحديث المنهج بنجاح');
        setEditDialogOpen(false);
        fetchCurricula();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    } finally {
      setUploading(false);
    }
  };

  // ── Delete curriculum ──
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/subject-curriculum?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المنهج بنجاح');
        fetchCurricula();
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في حذف المنهج');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    }
  };

  // ── View PDF ──
  const openViewPdf = (curriculum: Curriculum) => {
    setViewingPdf(curriculum);
    setViewDialogOpen(true);
  };

  // ── Download PDF ──
  const downloadPdf = (curriculum: Curriculum) => {
    const link = document.createElement('a');
    link.href = `/api/subject-curriculum/${curriculum.id}`;
    link.download = curriculum.pdfFileName;
    link.click();
  };

  // ── Stats ──
  const totalCurricula = curricula.length;
  const totalSubjects = subjects.length;
  const coveredSubjects = new Set(curricula.map((c) => c.subjectId)).size;

  // ── Render ──
  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-indigo-200 dark:shadow-indigo-950">
              <BookMarked className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                إدارة المنهج الدراسي
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                رفع ملفات PDF للمناهج الدراسية لكل مادة وصف
              </p>
            </div>
          </div>

          <Button
            onClick={openUploadDialog}
            className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shadow-lg shadow-indigo-200 dark:shadow-indigo-950"
          >
            <Upload className="w-4 h-4" />
            رفع منهج جديد
          </Button>
        </div>
      </motion.div>

      {/* Filters Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {/* Grade Select */}
        <div className="space-y-1.5">
          <Label className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <GraduationCap className="w-3.5 h-3.5" />
            الصف الدراسي
          </Label>
          <Select
            value={selectedGrade || '__all__'}
            onValueChange={(v) => {
              setSelectedGrade(v === '__all__' ? '' : v);
            }}
          >
            <SelectTrigger className="h-11 rounded-xl">
              <SelectValue placeholder="جميع الصفوف" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">جميع الصفوف</SelectItem>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Search */}
        <div className="space-y-1.5 sm:col-span-2">
          <Label className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <Search className="w-3.5 h-3.5" />
            بحث
          </Label>
          <div className="relative">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مادة أو منهج..."
              className="h-11 rounded-xl pr-10"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3"
      >
        <Card className="border-0 shadow-sm bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-950/50 dark:to-indigo-900/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-200 dark:bg-indigo-800 flex items-center justify-center">
                <FileUp className="w-5 h-5 text-indigo-700 dark:text-indigo-300" />
              </div>
              <div>
                <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{totalCurricula}</p>
                <p className="text-xs text-indigo-500 dark:text-indigo-400">منهج مرفوع</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/50 dark:to-emerald-900/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-200 dark:bg-emerald-800 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{coveredSubjects}</p>
                <p className="text-xs text-emerald-500 dark:text-emerald-400">مادة مغطاة</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {selectedGrade && (
          <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/50 dark:to-amber-900/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-200 dark:bg-amber-800 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-amber-700 dark:text-amber-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{totalSubjects}</p>
                  <p className="text-xs text-amber-500 dark:text-amber-400">مادة في {selectedGrade}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Content Area */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {loadingCurricula ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="border-0 animate-pulse">
                <CardContent className="p-5 h-40" />
              </Card>
            ))}
          </div>
        ) : filteredCurricula.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileUp className="w-12 h-12 text-gray-300 dark:text-gray-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-500 dark:text-gray-400 mb-2">
              {searchQuery ? 'لا توجد نتائج' : 'لا توجد مناهج مرفوعة'}
            </h2>
            <p className="text-sm text-gray-400 dark:text-gray-500 max-w-md mx-auto mb-6">
              {searchQuery
                ? 'لم يتم العثور على مناهج تطابق البحث. جرب كلمات مختلفة.'
                : 'ابدأ برفع ملفات PDF للمناهج الدراسية لكل مادة وصف'}
            </p>
            {!searchQuery && (
              <Button
                onClick={openUploadDialog}
                className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
              >
                <Upload className="w-4 h-4" />
                رفع منهج جديد
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredCurricula.map((curriculum, idx) => (
                <motion.div
                  key={curriculum.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="border-0 shadow-sm hover:shadow-md transition-shadow group overflow-hidden">
                    <CardContent className="p-0">
                      {/* Subject header bar */}
                      <div className="bg-gradient-to-l from-indigo-500 to-indigo-600 px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-white/80" />
                          <span className="text-white font-bold text-sm">{curriculum.subject.name}</span>
                        </div>
                        <Badge className="bg-white/20 text-white border-0 text-xs">
                          {curriculum.grade}
                        </Badge>
                      </div>

                      <div className="p-4 space-y-3">
                        {/* Title */}
                        <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm line-clamp-2">
                          {curriculum.title}
                        </h3>

                        {/* File info */}
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate flex-1">{curriculum.pdfFileName}</span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
                          <span>{formatFileSize(curriculum.fileSize)}</span>
                          <span className="w-1 h-1 rounded-full bg-gray-300" />
                          <span>{formatDate(curriculum.createdAt)}</span>
                        </div>

                        {curriculum.description && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 line-clamp-2">
                            {curriculum.description}
                          </p>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs gap-1.5 flex-1 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg"
                            onClick={() => openViewPdf(curriculum)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            عرض
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs gap-1.5 flex-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg"
                            onClick={() => downloadPdf(curriculum)}
                          >
                            <Download className="w-3.5 h-3.5" />
                            تحميل
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-amber-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950 rounded-lg"
                            onClick={() => openEditDialog(curriculum)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف المنهج؟</AlertDialogTitle>
                                <AlertDialogDescription>
                                  سيتم حذف منهج &quot;{curriculum.title}&quot; نهائياً. هذا الإجراء لا يمكن التراجع عنه.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(curriculum.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  حذف
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* ═══ Upload Dialog ═══ */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              رفع منهج جديد
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Grade */}
            <div className="space-y-1.5">
              <Label className="text-sm">
                الصف الدراسي <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formGrade}
                onValueChange={(v) => {
                  setFormGrade(v);
                  setFormSubjectId('');
                  setFormTitle('');
                  fetchSubjectsForGrade(v);
                }}
              >
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue placeholder="اختر الصف الدراسي" />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <Label className="text-sm">
                المادة الدراسية <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formSubjectId}
                onValueChange={(v) => {
                  setFormSubjectId(v);
                  // Auto-set title
                  const subj = subjects.find((s) => s.id === v);
                  if (subj && formGrade) {
                    setFormTitle(`${subj.name} - ${formGrade}`);
                  }
                }}
                disabled={!formGrade}
              >
                <SelectTrigger className="h-10 rounded-xl">
                  {loadingSubjects ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> جاري التحميل...
                    </span>
                  ) : (
                    <SelectValue placeholder={formGrade ? 'اختر المادة' : 'اختر الصف أولاً'} />
                  )}
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                      {s.isCore ? ' ★' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!formGrade && (
                <p className="text-xs text-amber-500">اختر الصف أولاً لعرض المواد المتاحة</p>
              )}
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-sm">عنوان المنهج — اختياري</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="يتم تعيينه تلقائياً عند اختيار المادة"
                className="h-10 rounded-xl"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-sm">وصف — اختياري</Label>
              <Textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="وصف مختصر للمنهج"
                className="rounded-xl min-h-[70px]"
              />
            </div>

            {/* File Upload */}
            <div className="space-y-1.5">
              <Label className="text-sm">
                ملف المنهج (PDF) <span className="text-red-500">*</span>
              </Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={(e) => handleFileSelect(e)}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`
                  border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors
                  ${formFilePreview
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/20'
                  }
                `}
              >
                {formFilePreview ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="w-8 h-8 text-emerald-500" />
                    <div className="text-right">
                      <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{formFilePreview}</p>
                      <p className="text-xs text-emerald-500 dark:text-emerald-400">اضغط لتغيير الملف</p>
                    </div>
                    <X className="w-4 h-4 text-red-400 mr-2" />
                  </div>
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      اضغط لاختيار ملف PDF
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      الحد الأقصى 50 ميجابايت
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Submit */}
            <Button
              onClick={handleUpload}
              disabled={saving || !formSubjectId || !formGrade || !formFile}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl h-11 disabled:opacity-50 gap-2"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري الرفع...
                </span>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  رفع المنهج
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ Edit Dialog ═══ */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
                <Pencil className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              تعديل المنهج
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Info display */}
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-indigo-500" />
              <div>
                <p className="text-sm font-medium">{editingCurriculum?.subject.name}</p>
                <p className="text-xs text-gray-400">{editingCurriculum?.grade}</p>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-sm">عنوان المنهج</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-sm">وصف</Label>
              <Textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="rounded-xl min-h-[70px]"
              />
            </div>

            {/* Replace File */}
            <div className="space-y-1.5">
              <Label className="text-sm">استبدال ملف PDF — اختياري</Label>
              <input
                ref={editFileInputRef}
                type="file"
                accept=".pdf"
                onChange={(e) => handleFileSelect(e, true)}
                className="hidden"
              />
              <div
                onClick={() => editFileInputRef.current?.click()}
                className={`
                  border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors
                  ${editFile
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-amber-300 hover:bg-amber-50/50 dark:hover:border-amber-700 dark:hover:bg-amber-950/20'
                  }
                `}
              >
                {editFile ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="w-6 h-6 text-emerald-500" />
                    <div className="text-right">
                      <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{editFile.name}</p>
                      <p className="text-xs text-emerald-500">سيتم استبدال الملف الحالي</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <Upload className="w-5 h-5 text-gray-400" />
                    <p className="text-sm text-gray-500">
                      الملف الحالي: {editingCurriculum?.pdfFileName}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Save */}
            <Button
              onClick={handleEditSave}
              disabled={saving}
              className="w-full bg-amber-600 hover:bg-amber-700 rounded-xl h-11 disabled:opacity-50 gap-2"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري الحفظ...
                </span>
              ) : (
                <>
                  <Pencil className="w-4 h-4" />
                  حفظ التعديلات
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ View PDF Dialog ═══ */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent dir="rtl" className="max-w-4xl h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 shrink-0">
            <DialogTitle className="flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-indigo-500" />
              {viewingPdf?.title || viewingPdf?.pdfFileName}
              <Button
                variant="ghost"
                size="sm"
                className="mr-auto h-7 gap-1 text-xs"
                onClick={() => viewingPdf && downloadPdf(viewingPdf)}
              >
                <Download className="w-3 h-3" />
                تحميل
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {viewingPdf && (
              <iframe
                src={`/api/subject-curriculum/${viewingPdf.id}`}
                className="w-full h-full border-0"
                title={viewingPdf.pdfFileName}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
