'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users, Plus, Trash2, UserPlus, Pencil, Search,
  GraduationCap, ChevronDown, ChevronLeft, LayoutList,
  LayoutGrid, BookOpen, Download, Printer, BarChart3,
  CheckSquare, Square, Upload, FileSpreadsheet,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';

// ─── Types ──────────────────────────────────────────────

interface ClassSectionInfo {
  id: string;
  name: string;
  grade: string;
  sectionType: string | null;
}

interface Student {
  id: string;
  name: string;
  studentId?: string | null;
  grade?: string | null;
  classRoom?: string | null;
  classSectionId?: string | null;
  classSection?: ClassSectionInfo | null;
  createdAt: string;
}

interface SectionGroup {
  sectionId: string | null;
  sectionName: string;
  sectionType: string | null;
  students: Student[];
}

interface GradeGroup {
  grade: string;
  students: Student[];
  sections: SectionGroup[];
  totalStudents: number;
  totalSections: number;
}

// ─── Constants ──────────────────────────────────────────

const GRADES = [
  'الصف السابع',
  'الصف الثامن',
  'الأول الثانوي',
  'الثاني الثانوي',
] as const;

const GRADE_COLORS: Record<string, { bg: string; border: string; text: string; accent: string; light: string }> = {
  'الصف السابع': {
    bg: 'bg-indigo-600',
    border: 'border-indigo-500',
    text: 'text-indigo-700',
    accent: 'bg-indigo-50',
    light: 'bg-indigo-100/60',
  },
  'الصف الثامن': {
    bg: 'bg-blue-600',
    border: 'border-blue-500',
    text: 'text-blue-700',
    accent: 'bg-blue-50',
    light: 'bg-blue-100/60',
  },
  'الأول الثانوي': {
    bg: 'bg-amber-600',
    border: 'border-amber-500',
    text: 'text-amber-700',
    accent: 'bg-amber-50',
    light: 'bg-amber-100/60',
  },
  'الثاني الثانوي': {
    bg: 'bg-purple-600',
    border: 'border-purple-500',
    text: 'text-purple-700',
    accent: 'bg-purple-50',
    light: 'bg-purple-100/60',
  },
};

const GRADE_ICONS: Record<string, string> = {
  'الصف السابع': '🟢',
  'الصف الثامن': '🔵',
  'الأول الثانوي': '🟡',
  'الثاني الثانوي': '🟣',
};

function getGradeColor(grade: string) {
  return GRADE_COLORS[grade] || { bg: 'bg-gray-600', border: 'border-gray-500', text: 'text-gray-700', accent: 'bg-gray-50', light: 'bg-gray-100/60' };
}

function getGradeIcon(grade: string) {
  return GRADE_ICONS[grade] || '📖';
}

const isSecondaryGrade = (grade: string) => grade === 'الأول الثانوي' || grade === 'الثاني الثانوي';

function generatePageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '...')[] = [];
  pages.push(1);
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
}

// ─── Animation Variants ─────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const expandVariants = {
  collapsed: { height: 0, opacity: 0, overflow: 'hidden' },
  expanded: {
    height: 'auto',
    opacity: 1,
    overflow: 'hidden',
    transition: { duration: 0.35, ease: [0.04, 0.62, 0.23, 0.98] },
  },
};

// ─── Main Component ─────────────────────────────────────

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classSections, setClassSections] = useState<Array<{
    id: string; name: string; grade: string; sectionType: string | null;
    _count: { students: number };
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'class' | 'table'>('class');
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  // Dialog states
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form states
  const [form, setForm] = useState({
    name: '',
    studentId: '',
    grade: '',
    classSectionId: '',
  });
  const [editForm, setEditForm] = useState({
    name: '',
    studentId: '',
    grade: '',
    classSectionId: '',
  });
  const [bulkText, setBulkText] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [printOpen, setPrintOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [importGrade, setImportGrade] = useState('');
  const [importing, setImporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const PAGE_SIZE_OPTIONS = [10, 20, 50];
  const [importDragOver, setImportDragOver] = useState(false);

  // ─── Fetch Data ─────────────────────────────────────

  const fetchStudents = useCallback(async () => {
    try {
      const res = await fetch('/api/students');
      if (res.ok) {
        const json = await res.json();
        const data: Student[] = Array.isArray(json) ? json : (json.data || []);
        setStudents(data);
        // Auto-expand all grades on first load
        const grades = new Set(data.map((s) => s.grade).filter((g): g is string => !!g));
        if (grades.size > 0) {
          setExpandedGrades(grades);
        }
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الطلاب');
    }
  }, []);

  const fetchClassSections = useCallback(async () => {
    try {
      const res = await fetch('/api/settings/classes');
      if (res.ok) {
        setClassSections(await res.json());
      }
    } catch {
      // Silently fail - sections are optional grouping
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([fetchStudents(), fetchClassSections()]);
      setLoading(false);
    })();
  }, [fetchStudents, fetchClassSections]);

  // ─── Filtered + Grouped Data ────────────────────────

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        (s.grade && s.grade.includes(q)) ||
        (s.classSection?.name && s.classSection.name.includes(q))
    );
  }, [students, searchQuery]);

  // ─── Pagination ──────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(currentPage * pageSize, filteredStudents.length);
  const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

  // Reset page when filters or page size change
  useEffect(() => setCurrentPage(1), [searchQuery, pageSize]);

  const gradeGroups = useMemo(() => {
    const groups: Record<string, Student[]> = {};
    const hasSearch = searchQuery.trim().length > 0;
    const orderedGrades = GRADES.filter(
      (g) => students.some((s) => s.grade === g) || hasSearch
    );

    for (const student of filteredStudents) {
      const grade = student.grade || 'غير مصنف';
      if (!groups[grade]) groups[grade] = [];
      groups[grade].push(student);
    }

    return orderedGrades
      .map((grade) => {
        const gradeStudents = groups[grade];
        if (!gradeStudents) return null;

        // Group by section
        const sectionMap: Record<string, SectionGroup> = {};
        const sectionList: Array<{ id: string; name: string; grade: string; sectionType: string | null }> = classSections.filter(
          (cs) => cs.grade === grade
        );

        for (const cs of sectionList) {
          sectionMap[cs.id] = {
            sectionId: cs.id,
            sectionName: cs.name,
            sectionType: cs.sectionType,
            students: [],
          };
        }

        for (const student of gradeStudents) {
          const secId = student.classSectionId;
          if (secId && sectionMap[secId]) {
            sectionMap[secId].students.push(student);
          } else if (!secId && student.classRoom) {
            // Use classRoom as fallback grouping
            const key = `room_${student.classRoom}`;
            if (!sectionMap[key]) {
              sectionMap[key] = {
                sectionId: null,
                sectionName: student.classRoom,
                sectionType: null,
                students: [],
              };
            }
            sectionMap[key].students.push(student);
          } else {
            const key = 'unassigned';
            if (!sectionMap[key]) {
              sectionMap[key] = {
                sectionId: null,
                sectionName: 'غير مصنف',
                sectionType: null,
                students: [],
              };
            }
            sectionMap[key].students.push(student);
          }
        }

        // Include sections with 0 students
        for (const cs of sectionList) {
          if (!sectionMap[cs.id]?.students.length) {
            sectionMap[cs.id] = sectionMap[cs.id] || {
              sectionId: cs.id,
              sectionName: cs.name,
              sectionType: cs.sectionType,
              students: [],
            };
          }
        }

        const sections = Object.values(sectionMap);
        const uniqueSections = new Set(
          gradeStudents
            .map((s) => s.classSectionId || s.classRoom || 'غير مصنف')
            .filter(Boolean)
        );

        return {
          grade,
          students: gradeStudents,
          sections,
          totalStudents: gradeStudents.length,
          totalSections: uniqueSections.size,
        } as GradeGroup;
      })
      .filter(Boolean) as GradeGroup[];
  }, [filteredStudents, classSections, students, searchQuery]);

  // Available sections for a given grade (for dropdowns)
  const getSectionsForGrade = useCallback(
    (grade: string) => {
      return classSections
        .filter((cs) => cs.grade === grade)
        .map((cs) => ({
          value: cs.id,
          label: cs.name + (cs.sectionType ? ` (${cs.sectionType})` : ''),
        }));
    },
    [classSections]
  );

  // Stats
  const totalGrades = new Set(students.map((s) => s.grade).filter(Boolean)).size;
  const totalSectionsCount = classSections.length || new Set(students.map((s) => s.classSectionId || s.classRoom).filter(Boolean)).size;

  // ─── Toggle handlers ────────────────────────────────

  const toggleGrade = (grade: string) => {
    setExpandedGrades((prev) => {
      const next = new Set(prev);
      if (next.has(grade)) next.delete(grade);
      else next.add(grade);
      return next;
    });
  };

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // ─── CRUD Handlers ──────────────────────────────────

  const handleAdd = async () => {
    if (!form.name.trim()) return toast.error('اسم الطالب مطلوب');
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        studentId: form.studentId.trim() || '',
        grade: form.grade,
        classSectionId: form.classSectionId || '',
      };
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success('تمت إضافة الطالب');
        setAddOpen(false);
        setForm({ name: '', studentId: '', grade: '', classSectionId: '' });
        fetchStudents();
        fetchClassSections();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في إضافة الطالب');
      }
    } catch {
      toast.error('حدث خطأ أثناء إضافة الطالب');
    }
  };

  const handleBulkAdd = async () => {
    const lines = bulkText.split('\n').filter((l) => l.trim());
    if (lines.length === 0) return toast.error('أدخل بيانات الطلاب');
    const studentsData = lines
      .map((line) => {
        // Support both Arabic comma (،) and regular comma
        const parts = line.replace(/،/g, ',').split(',').map((p) => p.trim());
        return {
          name: parts[0] || '',
          studentId: parts[1] || '',
          grade: parts[2] || '',
        };
      })
      .filter((s) => s.name);

    if (studentsData.length === 0) return toast.error('لم يتم التعرف على أي بيانات');

    try {
      const res = await fetch('/api/students/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: studentsData }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`تمت إضافة ${data.count} طالب`);
        setBulkOpen(false);
        setBulkText('');
        fetchStudents();
        fetchClassSections();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في إضافة الطلاب');
      }
    } catch {
      toast.error('حدث خطأ أثناء إضافة الطلاب');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الطالب');
        fetchStudents();
        fetchClassSections();
      } else {
        toast.error('فشل في حذف الطالب');
      }
    } catch {
      toast.error('حدث خطأ أثناء حذف الطالب');
    }
  };

  const openEditDialog = (student: Student) => {
    setEditingStudent(student);
    setEditForm({
      name: student.name,
      studentId: student.studentId || '',
      grade: student.grade || '',
      classSectionId: student.classSectionId || '',
    });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!editingStudent || !editForm.name.trim()) return toast.error('اسم الطالب مطلوب');
    try {
      const res = await fetch(`/api/students/${editingStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        toast.success('تم تعديل بيانات الطالب');
        setEditOpen(false);
        setEditingStudent(null);
        fetchStudents();
        fetchClassSections();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في تعديل بيانات الطالب');
      }
    } catch {
      toast.error('حدث خطأ أثناء تعديل بيانات الطالب');
    }
  };

  const openAddToSection = (grade: string, sectionId: string) => {
    setForm({ name: '', studentId: '', grade, classSectionId: sectionId });
    setAddOpen(true);
  };

  // ─── Excel Import Handler ───────────────────────

  const handleImportExcel = async () => {
    if (!importFile) return toast.error('اختر ملفاً أولاً');
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      if (importGrade) formData.append('grade', importGrade);
      const res = await fetch('/api/students/import-excel', { method: 'POST', body: formData });
      if (res.ok) {
        const data = await res.json();
        toast.success(`تم استيراد ${data.added} طالب${data.skipped > 0 ? ` (تم تخطي ${data.skipped})` : ''}`);
        setImportOpen(false);
        setImportFile(null);
        setImportGrade('');
        fetchStudents();
        fetchClassSections();
      } else {
        const data = await res.json();
        toast.error(data.error || 'فشل في استيراد الملف');
      }
    } catch { toast.error('حدث خطأ أثناء استيراد الملف'); }
    finally { setImporting(false); }
  };

  // ─── Export Handler ────────────────────────────────

  const handleExportExcel = () => {
    const headers = ['رقم', 'اسم الطالب', 'رقم الطالب', 'الصف', 'الفصل'];
    const rows = filteredStudents.map((s, i) => [
      i + 1,
      s.name,
      s.studentId || '',
      s.grade || '',
      s.classSection?.name || s.classRoom || '',
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('تم تصدير الطلاب بنجاح');
  };

  // ─── Print Handler ─────────────────────────────────

  const handlePrint = () => {
    setPrintOpen(true);
  };

  // ─── Bulk Delete Handler ───────────────────────────

  const handleBulkDelete = async () => {
    if (selectedStudents.size === 0) return toast.error('لم يتم تحديد أي طالب');
    setBulkDeleting(true);
    try {
      const ids = Array.from(selectedStudents);
      const res = await fetch('/api/students/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({ count: ids.length }));
        toast.success(`تم حذف ${data.count || ids.length} طالب`);
        setSelectedStudents(new Set());
        fetchStudents();
        fetchClassSections();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في حذف الطلاب');
      }
    } catch {
      toast.error('حدث خطأ أثناء حذف الطلاب');
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedStudents.size === filteredStudents.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredStudents.map(s => s.id)));
    }
  };

  const toggleSelectStudent = (id: string) => {
    setSelectedStudents(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ─── Computed Stats ────────────────────────────────

  const avgStudentsPerSection = totalSectionsCount > 0
    ? Math.round(students.length / totalSectionsCount * 10) / 10
    : 0;

  // ─── Render: Loading Skeleton ───────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-5 w-72" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border shadow-sm">
            <Skeleton className="h-20 w-full rounded-t-lg" />
            <CardContent className="p-4 space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // ─── Render ─────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ─── Header ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-indigo-600" />
            إدارة الطلاب
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            {students.length} طالب في {totalGrades} صف{' '}
            {totalSectionsCount > 0 ? `و ${totalSectionsCount} فصل` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Export Button */}
          <Button
            variant="outline"
            className="rounded-xl gap-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800"
            onClick={handleExportExcel}
          >
            <Download className="w-4 h-4" />
            تصدير
          </Button>

          {/* Print Button */}
          <Button
            variant="outline"
            className="rounded-xl gap-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-gray-800"
            onClick={handlePrint}
          >
            <Printer className="w-4 h-4" />
            طباعة
          </Button>

          <Button
            onClick={() => setBulkOpen(true)}
            variant="outline"
            className="rounded-xl gap-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800"
          >
            <UserPlus className="w-4 h-4" />
            إضافة متعددة
          </Button>
          <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
            <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إضافة طلاب متعددين</DialogTitle>
                <DialogDescription className="sr-only">إضافة عدة طلاب دفعة واحدة</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-gray-500">
                    أدخل بيانات كل طالب في سطر: الاسم، رقم الطالب، الصف
                  </Label>
                  <Textarea
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    rows={8}
                    placeholder={`أحمد محمد، 2024001، الصف السابع\nفاطمة علي، 2024002، الصف السابع\nعمر خالد، 2024003، الصف الثامن`}
                    className="mt-2 font-mono text-sm"
                  />
                </div>
                <Button
                  onClick={handleBulkAdd}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  إضافة الطلاب
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            onClick={() => setImportOpen(true)}
            variant="outline"
            className="rounded-xl gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
          >
            <Upload className="w-4 h-4" />
            استيراد Excel
          </Button>
          <Dialog open={importOpen} onOpenChange={(open) => { setImportOpen(open); if (!open) { setImportFile(null); setImportGrade(''); } }}>
            <DialogContent dir="rtl" className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  استيراد طلاب من Excel
                </DialogTitle>
                <DialogDescription className="sr-only">استيراد قائمة الطلاب من ملف Excel أو CSV</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">اختر ملف Excel أو CSV</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${importDragOver ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30' : 'border-gray-300 dark:border-gray-600 hover:border-emerald-400 dark:hover:border-emerald-500'}${importFile ? ' border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setImportDragOver(true); }}
                    onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setImportDragOver(false); }}
                    onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setImportDragOver(false); const file = e.dataTransfer.files[0]; if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) { setImportFile(file); } else { toast.error('يرجى اختيار ملف Excel أو CSV'); } }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    {importFile ? (
                      <div className="flex items-center justify-center gap-2 text-emerald-700 dark:text-emerald-400">
                        <FileSpreadsheet className="w-8 h-8" />
                        <div className="text-right">
                          <p className="text-sm font-medium">{importFile.name}</p>
                          <p className="text-xs text-gray-400">اضغط أو اسحب لتغيير الملف</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className={`w-10 h-10 mx-auto ${importDragOver ? 'text-emerald-500' : 'text-gray-400'}`} />
                        <p className="text-sm text-gray-500">اسحب الملف هنا أو <span className="text-emerald-600 font-medium">اضغط للاختيار</span></p>
                        <p className="text-xs text-gray-400">xlsx, xls, csv</p>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">الصف (اختياري)</Label>
                  <Select value={importGrade} onValueChange={setImportGrade}>
                    <SelectTrigger><SelectValue placeholder="اختر الصف" /></SelectTrigger>
                    <SelectContent>
                      {GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs text-gray-500 space-y-1">
                  <p className="font-semibold text-gray-700 dark:text-gray-300">الأعمدة المدعومة في الملف:</p>
                  <p>• الاسم (أو name) — مطلوب</p>
                  <p>• رقم الطالب (أو studentId) — اختياري</p>
                  <p>• الصف (أو grade) — اختياري</p>
                </div>
                <Button onClick={handleImportExcel} disabled={!importFile || importing} className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl gap-2">
                  {importing ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الاستيراد...</> : <><Upload className="w-4 h-4" /> استيراد</>}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            onClick={() => setAddOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
          >
            <Plus className="w-4 h-4" />
            إضافة طالب
          </Button>
          <Dialog open={addOpen} onOpenChange={(open) => {
            if (!open) setForm({ name: '', studentId: '', grade: '', classSectionId: '' });
            setAddOpen(open);
          }}>
            <DialogContent dir="rtl" className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إضافة طالب جديد</DialogTitle>
                <DialogDescription className="sr-only">إضافة طالب جديد إلى النظام</DialogDescription>
              </DialogHeader>
              <StudentForm
                form={form}
                setForm={setForm}
                getSectionsForGrade={getSectionsForGrade}
              />
              <Button
                onClick={handleAdd}
                className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
              >
                إضافة
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* ─── Edit Dialog ─────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent dir="rtl" className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل بيانات الطالب</DialogTitle>
            <DialogDescription className="sr-only">تعديل بيانات الطالب المحدد</DialogDescription>
          </DialogHeader>
          <StudentForm
            form={editForm}
            setForm={setEditForm}
            getSectionsForGrade={getSectionsForGrade}
          />
          <Button
            onClick={handleEdit}
            className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
          >
            حفظ التعديلات
          </Button>
        </DialogContent>
      </Dialog>

      {/* ─── Statistics Cards ────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-indigo-100 text-xs">إجمالي الطلاب</p>
                  <p className="text-2xl font-bold">{students.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-blue-100 text-xs">عدد الصفوف</p>
                  <p className="text-2xl font-bold">{totalGrades}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-amber-100 text-xs">عدد الفصول</p>
                  <p className="text-2xl font-bold">{totalSectionsCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="border-0 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-purple-100 text-xs">متوسط الطلاب/فصل</p>
                  <p className="text-2xl font-bold">{avgStudentsPerSection}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Tabs: View Mode ─────────────────────────── */}
      <Tabs
        value={viewMode}
        onValueChange={(v) => setViewMode(v as 'class' | 'table')}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <TabsList className="h-10">
            <TabsTrigger value="class" className="gap-2 px-4">
              <LayoutGrid className="w-4 h-4" />
              عرض الفصول
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-2 px-4">
              <LayoutList className="w-4 h-4" />
              عرض الجدول
            </TabsTrigger>
          </TabsList>

          {/* Search */}
          <div className="relative max-w-sm w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="البحث بالاسم أو رقم الطالب أو الفصل..."
              className="pr-9 rounded-xl"
            />
          </div>
        </div>

        {/* ─── Class View ────────────────────────────── */}
        <TabsContent value="class">
          {students.length === 0 ? (
            <EmptyState />
          ) : gradeGroups.length === 0 && searchQuery ? (
            <NoResults />
          ) : (
            <motion.div
              className="space-y-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {gradeGroups.map((group) => (
                <GradeCard
                  key={group.grade}
                  group={group}
                  isExpanded={expandedGrades.has(group.grade)}
                  onToggle={() => toggleGrade(group.grade)}
                  expandedSections={expandedSections}
                  onToggleSection={toggleSection}
                  onEdit={openEditDialog}
                  onDelete={handleDelete}
                  onAddToSection={openAddToSection}
                />
              ))}
            </motion.div>
          )}
        </TabsContent>

        {/* ─── Table View ────────────────────────────── */}
        <TabsContent value="table">
          <Card className="border-0 bg-white overflow-hidden shadow-sm">
            <CardContent className="p-0">
              {filteredStudents.length === 0 ? (
                searchQuery ? <NoResults /> : <EmptyState />
              ) : null}
              {filteredStudents.length > 0 && (
                <div>
                  {/* Bulk Actions Bar */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b bg-gray-50/80">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
                      >
                        {selectedStudents.size === filteredStudents.length && filteredStudents.length > 0 ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400" />
                        )}
                        تحديد الكل
                      </button>
                      {selectedStudents.size > 0 && (
                        <Badge variant="secondary" className="rounded-full bg-indigo-100 text-indigo-700">
                          {selectedStudents.size} محدد
                        </Badge>
                      )}
                    </div>
                    {selectedStudents.size > 0 && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-lg gap-1.5 text-xs border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
                            disabled={bulkDeleting}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            حذف المحدد ({selectedStudents.size})
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف الطلاب المحددين؟</AlertDialogTitle>
                            <AlertDialogDescription>
                              سيتم حذف {selectedStudents.size} طالب نهائياً. لا يمكن التراجع عن هذا الإجراء.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setSelectedStudents(new Set())}>إلغاء</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleBulkDelete}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              {bulkDeleting ? 'جارٍ الحذف...' : 'حذف الكل'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12 text-center">
                            <Checkbox
                              checked={selectedStudents.size === filteredStudents.length && filteredStudents.length > 0}
                              onCheckedChange={toggleSelectAll}
                              className="mr-auto ml-auto"
                            />
                          </TableHead>
                          <TableHead className="w-16 text-center">#</TableHead>
                          <TableHead>اسم الطالب</TableHead>
                          <TableHead className="hidden sm:table-cell">رقم الطالب</TableHead>
                          <TableHead className="hidden md:table-cell">الصف</TableHead>
                          <TableHead className="hidden lg:table-cell">الفصل</TableHead>
                          <TableHead className="w-28 text-center">إجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedStudents.map((student, i) => (
                          <TableRow
                            key={student.id}
                            className={`group ${selectedStudents.has(student.id) ? 'bg-indigo-50/50' : ''}`}
                          >
                            <TableCell className="text-center">
                              <Checkbox
                                checked={selectedStudents.has(student.id)}
                                onCheckedChange={() => toggleSelectStudent(student.id)}
                                className="mr-auto ml-auto"
                              />
                            </TableCell>
                            <TableCell className="text-center text-gray-400 text-sm">
                              {startIndex + i + 1}
                            </TableCell>
                            <TableCell className="font-medium">{student.name}</TableCell>
                            <TableCell className="hidden sm:table-cell text-gray-500">
                              {student.studentId || '-'}
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              {student.grade && (
                                <GradeBadge grade={student.grade} />
                              )}
                            </TableCell>
                            <TableCell className="hidden lg:table-cell text-gray-500">
                              {student.classSection?.name || student.classRoom || '-'}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                                  onClick={() => openEditDialog(student)}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent dir="rtl">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>حذف الطالب؟</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        سيتم حذف &quot;{student.name}&quot; نهائياً.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDelete(student.id)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        حذف
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              {filteredStudents.length > 0 && totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-gray-50/50 dark:bg-gray-800/50">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    عرض {startIndex + 1} - {endIndex} من {filteredStudents.length} طالب
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="rounded-lg">السابق</Button>
                      {generatePageNumbers(currentPage, totalPages).map((item, idx) =>
                        item === '...' ? (
                          <span key={`ellipsis-${idx}`} className="w-8 h-8 flex items-center justify-center text-gray-400">...</span>
                        ) : (
                          <Button key={item} variant={currentPage === item ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(item as number)} className="w-8 h-8 p-0 rounded-lg">{item}</Button>
                        )
                      )}
                      <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="rounded-lg">التالي</Button>
                    </div>
                    <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                      <SelectTrigger className="h-8 w-[5.5rem] text-xs rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGE_SIZE_OPTIONS.map(opt => (
                          <SelectItem key={opt} value={String(opt)}>{opt} / صفحة</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ─── Print Dialog ────────────────────────────── */}
      <Dialog open={printOpen} onOpenChange={setPrintOpen}>
        <DialogContent dir="rtl" className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-gray-600" />
              طباعة قوائم الطلاب
            </DialogTitle>
          </DialogHeader>

          <div id="print-area" className="space-y-6 print-area">
            {/* Print Header */}
            <div className="text-center border-b pb-4">
              <h2 className="text-xl font-bold text-gray-900">مسبك الامتحانات - قوائم الطلاب</h2>
              <p className="text-sm text-gray-500 mt-1">
                إجمالي {students.length} طالب | {totalGrades} صف | {totalSectionsCount} فصل
              </p>
            </div>

            {/* Grade Sections */}
            {gradeGroups.map((group) => (
              <div key={group.grade} className="break-inside-avoid">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">{getGradeIcon(group.grade)}</span>
                  <h3 className="font-bold text-base text-gray-800">{group.grade}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {group.totalStudents} طالب
                  </Badge>
                </div>
                {group.sections.map((section) => (
                  <div key={`${group.grade}_${section.sectionId || section.sectionName}`} className="mb-4 break-inside-avoid">
                    <h4 className="font-semibold text-sm text-gray-700 mb-2 flex items-center gap-2">
                      <span>شعبة {section.sectionName}</span>
                      {section.sectionType && (
                        <Badge variant="outline" className="text-xs">{section.sectionType}</Badge>
                      )}
                      <span className="text-gray-400">({section.students.length} طالب)</span>
                    </h4>
                    {section.students.length > 0 ? (
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="border border-gray-300 px-3 py-1.5 text-center text-xs font-medium w-12">#</th>
                            <th className="border border-gray-300 px-3 py-1.5 text-right text-xs font-medium">اسم الطالب</th>
                            <th className="border border-gray-300 px-3 py-1.5 text-right text-xs font-medium w-28">رقم الطالب</th>
                          </tr>
                        </thead>
                        <tbody>
                          {section.students.map((student, idx) => (
                            <tr key={student.id}>
                              <td className="border border-gray-300 px-3 py-1 text-center text-xs">{idx + 1}</td>
                              <td className="border border-gray-300 px-3 py-1 text-xs">{student.name}</td>
                              <td className="border border-gray-300 px-3 py-1 text-center text-xs">{student.studentId || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-xs text-gray-400 italic">لا يوجد طلاب</p>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t">
            <Button
              onClick={() => {
                const printContent = document.getElementById('print-area');
                if (!printContent) return;
                const printWindow = window.open('', '_blank');
                if (!printWindow) return;
                printWindow.document.write(`
                  <!DOCTYPE html>
                  <html dir="rtl" lang="ar">
                  <head>
                    <meta charset="UTF-8">
                    <title>قوائم الطلاب</title>
                    <style>
                      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; direction: rtl; }
                      table { width: 100%; border-collapse: collapse; }
                      th, td { border: 1px solid #ccc; padding: 6px 10px; font-size: 12px; }
                      th { background: #f5f5f5; font-weight: 600; }
                      .badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; background: #f0fdf4; color: #166534; }
                      h2 { font-size: 20px; margin-bottom: 4px; }
                      h3 { font-size: 16px; margin-bottom: 8px; }
                      h4 { font-size: 14px; margin-bottom: 6px; }
                      .section-block { margin-bottom: 16px; }
                      @media print { body { padding: 0; } }
                    </style>
                  </head>
                  <body>${printContent.innerHTML}</body>
                  </html>
                `);
                printWindow.document.close();
                printWindow.focus();
                printWindow.print();
                printWindow.close();
              }}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
            >
              <Printer className="w-4 h-4" />
              طباعة
            </Button>
            <Button
              variant="outline"
              onClick={() => setPrintOpen(false)}
              className="rounded-xl"
            >
              إغلاق
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Sub-Components ─────────────────────────────────────

function GradeBadge({ grade }: { grade: string }) {
  const colors = getGradeColor(grade);
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors.accent} ${colors.text}`}>
      {grade}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 text-gray-400">
      <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
      <p className="text-lg font-medium">لا يوجد طلاب</p>
      <p className="text-sm mt-1">أضف طلاب جدد للبدء</p>
    </div>
  );
}

function NoResults() {
  return (
    <div className="text-center py-16 text-gray-400">
      <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
      <p className="font-medium">لا توجد نتائج مطابقة</p>
      <p className="text-sm mt-1">جرب البحث بكلمات أخرى</p>
    </div>
  );
}

function StudentForm({
  form,
  setForm,
  getSectionsForGrade,
}: {
  form: { name: string; studentId: string; grade: string; classSectionId: string };
  setForm: React.Dispatch<React.SetStateAction<typeof form>>;
  getSectionsForGrade: (grade: string) => Array<{ value: string; label: string }>;
}) {
  const sections = form.grade ? getSectionsForGrade(form.grade) : [];
  const showSectionType = form.grade ? isSecondaryGrade(form.grade) : false;

  return (
    <div className="space-y-4">
      <div>
        <Label>اسم الطالب <span className="text-red-500">*</span></Label>
        <Input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="الاسم الكامل"
          className="rounded-xl"
        />
      </div>
      <div>
        <Label>رقم الطالب</Label>
        <Input
          value={form.studentId}
          onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
          placeholder="مثال: 2024001"
          className="rounded-xl"
        />
      </div>
      <div>
        <Label>الصف</Label>
        <Select
          value={form.grade}
          onValueChange={(v) => setForm((f) => ({ ...f, grade: v, classSectionId: '' }))}
        >
          <SelectTrigger className="w-full rounded-xl">
            <SelectValue placeholder="اختر الصف" />
          </SelectTrigger>
          <SelectContent>
            {GRADES.map((g) => (
              <SelectItem key={g} value={g}>
                {getGradeIcon(g)} {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {form.grade && (
        <div>
          <Label>الفصل</Label>
          <Select
            value={form.classSectionId}
            onValueChange={(v) => setForm((f) => ({ ...f, classSectionId: v }))}
          >
            <SelectTrigger className="w-full rounded-xl">
              <SelectValue placeholder="اختر الفصل" />
            </SelectTrigger>
            <SelectContent>
              {sections.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
              {sections.length === 0 && (
                <SelectItem value="__none" disabled>
                  لا توجد فصول مسجلة لهذا الصف
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      )}
      {showSectionType && (
        <p className="text-xs text-gray-400">
          💡 إذا لم تجد الفصل المناسب، تأكد من إضافته أولاً من صفحة إعدادات الفصول.
        </p>
      )}
    </div>
  );
}

function GradeCard({
  group,
  isExpanded,
  onToggle,
  expandedSections,
  onToggleSection,
  onEdit,
  onDelete,
  onAddToSection,
}: {
  group: GradeGroup;
  isExpanded: boolean;
  onToggle: () => void;
  expandedSections: Set<string>;
  onToggleSection: (key: string) => void;
  onEdit: (student: Student) => void;
  onDelete: (id: string) => void;
  onAddToSection: (grade: string, sectionId: string) => void;
}) {
  const colors = getGradeColor(group.grade);
  const icon = getGradeIcon(group.grade);

  return (
    <motion.div variants={itemVariants}>
      <Card className={`border-2 ${isExpanded ? colors.border : 'border-gray-200'} overflow-hidden transition-colors shadow-sm`}>
        {/* Grade Header */}
        <button
          onClick={onToggle}
          className="w-full text-right"
        >
          <CardHeader className={`py-4 px-5 ${isExpanded ? colors.accent : 'bg-white'} transition-colors`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xl">{icon}</span>
                <div>
                  <h3 className={`font-bold text-lg ${colors.text}`}>{group.grade}</h3>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2">
                  <Badge variant="secondary" className="rounded-full px-3">
                    <Users className="w-3.5 h-3.5 ml-1" />
                    {group.totalStudents} طالب
                  </Badge>
                  <Badge variant="outline" className="rounded-full px-3">
                    <BookOpen className="w-3.5 h-3.5 ml-1" />
                    {group.totalSections} فصل
                  </Badge>
                </div>
                <motion.div
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <ChevronDown className="w-5 h-5 text-gray-500" />
                </motion.div>
              </div>
            </div>
          </CardHeader>
        </button>

        {/* Sections Content */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key="sections-content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1, overflow: 'hidden' }}
              exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
              transition={{ duration: 0.35, ease: [0.04, 0.62, 0.23, 0.98] }}
            >
              <CardContent className="pt-0 pb-4 px-3 space-y-3">
                {group.sections.map((section) => {
                  const sectionKey = `${group.grade}_${section.sectionId || section.sectionName}`;
                  const isSectionExpanded = expandedSections.has(sectionKey);
                  const secColors = getGradeColor(group.grade);

                  return (
                    <motion.div
                      key={sectionKey}
                      variants={itemVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      <div className={`rounded-xl border ${isSectionExpanded ? secColors.border : 'border-gray-200'} overflow-hidden transition-colors`}>
                        {/* Section Header */}
                        <button
                          onClick={() => onToggleSection(sectionKey)}
                          className="w-full text-right"
                        >
                          <div className={`flex items-center justify-between gap-3 px-4 py-3 ${isSectionExpanded ? secColors.light : 'bg-white'} transition-colors`}>
                            <div className="flex items-center gap-3">
                              {isSectionExpanded ? (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronLeft className="w-4 h-4 text-gray-400" />
                              )}
                              <div>
                                <span className="font-semibold text-gray-800 text-sm">
                                  شعبة {section.sectionName}
                                </span>
                                {section.sectionType && (
                                  <Badge variant="outline" className="mr-2 text-xs rounded-full">
                                    {section.sectionType}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="rounded-full text-xs">
                                {section.students.length} طالب
                              </Badge>
                            </div>
                          </div>
                        </button>

                        {/* Section Students Table */}
                        <AnimatePresence initial={false}>
                          {isSectionExpanded && (
                            <motion.div
                              key={`section-table-${sectionKey}`}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1, overflow: 'hidden' }}
                              exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
                              transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
                            >
                              <div className="border-t bg-gray-50/50">
                                {/* Add student button for this section */}
                                {section.sectionId && (
                                  <div className="px-4 pt-3">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="rounded-lg gap-1.5 text-xs border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onAddToSection(group.grade, section.sectionId!);
                                      }}
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      إضافة طالب لهذا الفصل
                                    </Button>
                                  </div>
                                )}

                                {section.students.length === 0 ? (
                                  <div className="text-center py-6 text-gray-400 text-sm">
                                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                                    لا يوجد طلاب في هذا الفصل
                                  </div>
                                ) : (
                                  <div className="max-h-72 overflow-y-auto custom-scrollbar">
                                    <table className="w-full text-sm">
                                      <thead className="sticky top-0 bg-gray-100/90 backdrop-blur-sm z-10">
                                        <tr className="text-gray-500 text-xs">
                                          <th className="py-2.5 px-4 text-center w-12 font-medium">#</th>
                                          <th className="py-2.5 px-4 text-right font-medium">الاسم</th>
                                          <th className="py-2.5 px-4 text-right font-medium hidden sm:table-cell">رقم الطالب</th>
                                          <th className="py-2.5 px-4 text-center w-24 font-medium">إجراءات</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {section.students.map((student, idx) => (
                                          <tr
                                            key={student.id}
                                            className="border-t border-gray-100 hover:bg-white/80 transition-colors group"
                                          >
                                            <td className="py-2 px-4 text-center text-gray-400 text-xs">
                                              {idx + 1}
                                            </td>
                                            <td className="py-2 px-4 font-medium text-gray-800">
                                              {student.name}
                                            </td>
                                            <td className="py-2 px-4 text-gray-500 text-xs hidden sm:table-cell">
                                              {student.studentId || '-'}
                                            </td>
                                            <td className="py-2 px-4">
                                              <div className="flex items-center justify-center gap-0.5">
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEdit(student);
                                                  }}
                                                >
                                                  <Pencil className="w-3.5 h-3.5" />
                                                </Button>
                                                <AlertDialog>
                                                  <AlertDialogTrigger asChild>
                                                    <Button
                                                      variant="ghost"
                                                      size="icon"
                                                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50"
                                                      onClick={(e) => e.stopPropagation()}
                                                    >
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                  </AlertDialogTrigger>
                                                  <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                      <AlertDialogTitle>حذف الطالب؟</AlertDialogTitle>
                                                      <AlertDialogDescription>
                                                        سيتم حذف &quot;{student.name}&quot; نهائياً.
                                                      </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                                      <AlertDialogAction
                                                        onClick={() => onDelete(student.id)}
                                                        className="bg-red-600 hover:bg-red-700"
                                                      >
                                                        حذف
                                                      </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                  </AlertDialogContent>
                                                </AlertDialog>
                                              </div>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}
