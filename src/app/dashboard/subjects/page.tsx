'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  BookOpen, Plus, Pencil, Trash2, Search, GraduationCap, Star, Library, Loader2, X,
  ChevronDown, ChevronLeft, Layers, FolderOpen, FolderPlus, Award,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ── Constants ──────────────────────────────────────────────────
const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

const GRADE_COLORS: Record<string, string> = {
  'الصف السابع': 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800',
  'الصف الثامن': 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
  'الأول الثانوي': 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  'الثاني الثانوي': 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800',
};

const GRADE_ICON_COLORS: Record<string, string> = {
  'الصف السابع': 'from-sky-500 to-cyan-600',
  'الصف الثامن': 'from-emerald-500 to-teal-600',
  'الأول الثانوي': 'from-amber-500 to-orange-600',
  'الثاني الثانوي': 'from-rose-500 to-pink-600',
};

// ── Types ──────────────────────────────────────────────────────
interface Subject {
  id: string;
  name: string;
  nameEn?: string | null;
  grades: string;
  isCore: boolean;
  orderIndex: number;
  parentId?: string | null;
  hasSubSubjects: boolean;
  parent?: { id: string; name: string } | null;
  children?: Subject[];
  _count?: { topics: number; materials: number; children?: number };
  createdAt?: string;
  updatedAt?: string;
}

interface SubjectFormData {
  name: string;
  nameEn: string;
  grades: string[];
  isCore: boolean;
  orderIndex: number;
  parentId: string;
  hasSubSubjects: boolean;
}

interface ParentOption {
  id: string;
  name: string;
  childrenCount?: number;
}

const emptyForm: SubjectFormData = {
  name: '',
  nameEn: '',
  grades: [],
  isCore: true,
  orderIndex: 0,
  parentId: '',
  hasSubSubjects: false,
};

// ── Main Component ─────────────────────────────────────────────
export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeGrade, setActiveGrade] = useState(GRADES[0]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [form, setForm] = useState<SubjectFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [parentOptions, setParentOptions] = useState<ParentOption[]>([]);

  // ── Fetch subjects ──
  const fetchSubjects = useCallback(async () => {
    try {
      const res = await fetch(`/api/subjects?grade=${encodeURIComponent(activeGrade)}&includeChildren=true`);
      if (res.ok) {
        const data = await res.json();
        setSubjects(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('خطأ في تحميل المواد');
    } finally {
      setLoading(false);
    }
  }, [activeGrade]);

  // Fetch parent options (subjects that have hasSubSubjects=true)
  const fetchParentOptions = useCallback(async () => {
    try {
      const res = await fetch('/api/subjects');
      if (res.ok) {
        const data: Subject[] = await res.json();
        const parents = data
          .filter((s) => s.hasSubSubjects && !s.parentId)
          .map((s) => ({
            id: s.id,
            name: s.name,
            childrenCount: s._count?.children ?? 0,
          }));
        setParentOptions(parents);
      }
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchSubjects();
  }, [fetchSubjects]);

  useEffect(() => {
    fetchParentOptions();
  }, [fetchParentOptions]);

  // ── Toggle expand ──
  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Filtered subjects ──
  const filteredSubjects = useMemo(() => {
    if (!search.trim()) return subjects;
    const q = search.trim().toLowerCase();
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.nameEn && s.nameEn.toLowerCase().includes(q)) ||
        (s.children && s.children.some(
          (c) => c.name.toLowerCase().includes(q) || (c.nameEn && c.nameEn.toLowerCase().includes(q))
        ))
    );
  }, [subjects, search]);

  // ── Stats ──
  const stats = useMemo(() => {
    const allCore = subjects.filter((s) => s.isCore);
    const withSubs = subjects.filter((s) => s.hasSubSubjects);
    return {
      total: subjects.length,
      filtered: filteredSubjects.length,
      core: allCore.length,
      withSubs: withSubs.length,
    };
  }, [subjects, filteredSubjects]);

  // ── Dialog handlers ──
  const openCreateDialog = () => {
    setEditingSubject(null);
    setForm({ ...emptyForm, grades: [activeGrade] });
    setDialogOpen(true);
  };

  const openCreateSubDialog = (parentSubject?: Subject) => {
    setEditingSubject(null);
    setForm({
      ...emptyForm,
      grades: parentSubject ? parseGrades(parentSubject.grades) : [activeGrade],
      parentId: parentSubject?.id || '',
      hasSubSubjects: false,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (subject: Subject) => {
    setEditingSubject(subject);
    setForm({
      name: subject.name,
      nameEn: subject.nameEn || '',
      grades: parseGrades(subject.grades),
      isCore: subject.isCore,
      orderIndex: subject.orderIndex,
      parentId: subject.parentId || '',
      hasSubSubjects: subject.hasSubSubjects,
    });
    setDialogOpen(true);
  };

  const parseGrades = (gradesStr: string): string[] => {
    try { return JSON.parse(gradesStr); }
    catch { return []; }
  };

  const toggleGrade = (grade: string) => {
    setForm((prev) => ({
      ...prev,
      grades: prev.grades.includes(grade)
        ? prev.grades.filter((g) => g !== grade)
        : [...prev.grades, grade],
    }));
  };

  // ── Save (create or update) ──
  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('يرجى إدخال اسم المادة');
      return;
    }
    // If it's a sub-subject, grades are inherited from parent, so don't require
    if (!form.parentId && form.grades.length === 0) {
      toast.error('يرجى اختيار صف واحد على الأقل');
      return;
    }

    setSaving(true);
    try {
      const method = editingSubject ? 'PUT' : 'POST';
      const body = editingSubject
        ? { id: editingSubject.id, ...form }
        : form;

      const res = await fetch('/api/subjects', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(editingSubject ? 'تم تحديث المادة بنجاح' : 'تم إضافة المادة بنجاح');
        setDialogOpen(false);
        fetchSubjects();
        fetchParentOptions();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ──
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/subjects?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المادة');
        fetchSubjects();
        fetchParentOptions();
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في حذف المادة');
      }
    } catch {
      toast.error('خطأ في الاتصال');
    }
  };

  // ── Render ──
  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-lg',
              GRADE_ICON_COLORS[activeGrade] || 'from-violet-500 to-purple-600'
            )}>
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                إدارة المواد الدراسية
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                إضافة وتعديل المواد لكل صف دراسي — مع دعم التفرعات
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
      >
        <Card className="border-0 shadow-sm bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/40 dark:to-gray-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900 flex items-center justify-center">
                <Library className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">إجمالي المواد</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/40 dark:to-gray-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.core}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">مواد أساسية</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-teal-50 to-white dark:from-teal-950/40 dark:to-gray-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900 flex items-center justify-center">
                <FolderOpen className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.withSubs}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">مواد متفرعة</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/40 dark:to-gray-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.filtered}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {search.trim() ? 'نتائج البحث' : 'في الصف المحدد'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Grade Tabs + Search + Add */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="space-y-4"
      >
        {/* Grade Tabs */}
        <Tabs value={activeGrade} onValueChange={setActiveGrade} className="w-full">
          <TabsList className="w-full h-auto p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl">
            {GRADES.map((grade) => (
              <TabsTrigger
                key={grade}
                value={grade}
                className="flex-1 rounded-xl py-2.5 text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm transition-all"
              >
                {grade}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Search + Add Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم العربي أو الإنجليزي..."
              className="pr-10 rounded-xl h-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={openCreateDialog}
                  className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2 shadow-lg shadow-violet-200 dark:shadow-violet-950"
                >
                  <Plus className="w-4 h-4" />
                  إضافة مادة
                </Button>
              </DialogTrigger>

              <DialogContent dir="rtl" className="max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-900 flex items-center justify-center">
                      {editingSubject ? (
                        <Pencil className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      ) : (
                        <Plus className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      )}
                    </div>
                    {editingSubject ? 'تعديل المادة' : 'إضافة مادة جديدة'}
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 mt-2">
                  {/* Parent Subject (for sub-subjects) */}
                  <div className="space-y-1.5">
                    <Label className="text-sm">المادة الأم (اختياري — لإضافة فرع)</Label>
                    <Select
                      value={form.parentId}
                      onValueChange={(val) => setForm((p) => ({ ...p, parentId: val }))}
                    >
                      <SelectTrigger className="rounded-xl h-10">
                        <SelectValue placeholder="اختر المادة الأم إذا كانت مادة فرعية" />
                      </SelectTrigger>
                      <SelectContent>
                        {parentOptions.length === 0 ? (
                          <SelectItem value="__none" disabled>
                            لا توجد مواد متفرعة بعد
                          </SelectItem>
                        ) : (
                          parentOptions.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              <span className="flex items-center gap-2">
                                <FolderOpen className="w-4 h-4 text-violet-500" />
                                {p.name}
                                <span className="text-xs text-gray-400">({p.childrenCount} فروع)</span>
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    {form.parentId && (
                      <p className="text-xs text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/30 px-3 py-1.5 rounded-lg">
                        سيتم إنشاء هذه المادة كفرع من المادة الأم المحددة
                      </p>
                    )}
                  </div>

                  {/* Arabic Name */}
                  <div className="space-y-1.5">
                    <Label className="text-sm">
                      اسم المادة (عربي) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="مثال: الرياضيات"
                      className="h-10 rounded-xl"
                    />
                  </div>

                  {/* English Name */}
                  <div className="space-y-1.5">
                    <Label className="text-sm">اسم المادة (إنجليزي) — اختياري</Label>
                    <Input
                      value={form.nameEn}
                      onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
                      placeholder="e.g. Mathematics"
                      className="h-10 rounded-xl"
                      dir="ltr"
                    />
                  </div>

                  {/* Grade Checkboxes — hidden when adding sub-subject */}
                  {!form.parentId && (
                    <div className="space-y-2">
                      <Label className="text-sm">الصفوف الدراسية</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {GRADES.map((grade) => (
                          <label
                            key={grade}
                            className={cn(
                              'flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all',
                              form.grades.includes(grade)
                                ? 'border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950/50'
                                : 'border-gray-200 dark:border-gray-700 hover:border-violet-200 dark:hover:border-violet-800'
                            )}
                          >
                            <Checkbox
                              checked={form.grades.includes(grade)}
                              onCheckedChange={() => toggleGrade(grade)}
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              {grade}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* hasSubSubjects checkbox (only for parent subjects) */}
                  {!form.parentId && (
                    <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center gap-2">
                        <FolderPlus className="w-4 h-4 text-teal-500" />
                        <div>
                          <Label className="text-sm">تحتوي على تفرعات</Label>
                          <p className="text-[10px] text-gray-400">تفعيل هذا يسمح بإضافة مواد فرعية</p>
                        </div>
                      </div>
                      <Switch
                        checked={form.hasSubSubjects}
                        onCheckedChange={(v) => setForm((p) => ({ ...p, hasSubSubjects: v }))}
                      />
                    </div>
                  )}

                  {/* isCore + orderIndex */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={form.isCore}
                        onCheckedChange={(v) => setForm((p) => ({ ...p, isCore: v }))}
                      />
                      <Label className="text-sm">مادة أساسية</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-gray-500">الترتيب</Label>
                      <Input
                        type="number"
                        value={form.orderIndex}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, orderIndex: parseInt(e.target.value) || 0 }))
                        }
                        className="h-9 w-20 rounded-xl text-center"
                      />
                    </div>
                  </div>

                  {/* Save Button */}
                  <Button
                    onClick={handleSave}
                    disabled={saving || !form.name.trim()}
                    className="w-full bg-violet-600 hover:bg-violet-700 rounded-xl h-10 disabled:opacity-50"
                  >
                    {saving ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        جاري الحفظ...
                      </span>
                    ) : editingSubject ? (
                      'حفظ التعديلات'
                    ) : (
                      'إضافة المادة'
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </motion.div>

      {/* Results info */}
      {!loading && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm text-gray-500 dark:text-gray-400"
        >
          عرض {filteredSubjects.length} مادة {search && `— بحث: "${search}"`} في {activeGrade}
        </motion.p>
      )}

      {/* Subject Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="border-0 animate-pulse">
              <CardContent className="p-5 h-48" />
            </Card>
          ))}
        </div>
      ) : filteredSubjects.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-10 h-10 text-gray-300 dark:text-gray-600" />
          </div>
          <p className="text-lg font-medium text-gray-500 dark:text-gray-400">
            {search ? 'لا توجد مواد تطابق البحث' : 'لا توجد مواد لهذا الصف'}
          </p>
          <p className="text-sm mt-1 text-gray-400 dark:text-gray-500">
            أضف مادة جديدة للبدء
          </p>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeGrade}-${search}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {filteredSubjects.map((subject, i) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                index={i}
                expanded={expandedIds.has(subject.id)}
                onToggleExpand={() => toggleExpand(subject.id)}
                onEdit={openEditDialog}
                onDelete={handleDelete}
                onAddChild={openCreateSubDialog}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

// ── Subject Card (with expand/collapse for children) ────────────
function SubjectCard({
  subject,
  index,
  expanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onAddChild,
}: {
  subject: Subject;
  index: number;
  expanded: boolean;
  onToggleExpand: () => void;
  onEdit: (s: Subject) => void;
  onDelete: (id: string) => void;
  onAddChild: (parent?: Subject) => void;
}) {
  const hasChildren = subject.hasSubSubjects && subject.children && subject.children.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      layout
    >
      <Card className={cn(
        'overflow-hidden border-0 transition-all duration-300 group',
        hasChildren
          ? 'bg-white dark:bg-gray-900 shadow-md hover:shadow-lg'
          : 'bg-white dark:bg-gray-900 hover:shadow-md'
      )}>
        <CardContent className="p-5">
          {/* Header row */}
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className={cn(
              'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
              subject.isCore
                ? 'bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/60 dark:to-purple-900/60'
                : 'bg-gray-100 dark:bg-gray-800'
            )}>
              {hasChildren ? (
                <Layers className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              ) : (
                <BookOpen className={cn(
                  'w-5 h-5',
                  subject.isCore
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-gray-500 dark:text-gray-400'
                )} />
              )}
            </div>

            {/* Name & details */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-gray-900 dark:text-gray-100 text-lg leading-tight">
                  {subject.name}
                </h3>
                {subject.hasSubSubjects && (
                  <Badge className="bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800 hover:bg-teal-100 gap-1 text-[10px]">
                    <FolderOpen className="w-3 h-3" />
                    متفرعة
                  </Badge>
                )}
                {subject.isCore && !subject.hasSubSubjects && (
                  <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 hover:bg-amber-100 gap-1 text-[10px]">
                    <Star className="w-3 h-3" />
                    أساسية
                  </Badge>
                )}
              </div>
              {subject.nameEn && (
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5" dir="ltr">
                  {subject.nameEn}
                </p>
              )}

              {/* Badges row */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {parseGrades(subject.grades).map((grade) => (
                  <span
                    key={grade}
                    className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border',
                      GRADE_COLORS[grade] || 'bg-gray-100 text-gray-600 border-gray-200'
                    )}
                  >
                    {grade}
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              {subject.hasSubSubjects && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-teal-600 hover:text-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950 text-xs gap-1"
                  onClick={() => onAddChild(subject)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  فرع
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-violet-500 hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950"
                onClick={() => onEdit(subject)}
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir="rtl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف المادة؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      {subject._count?.children && subject._count.children > 0
                        ? `لا يمكن حذف هذه المادة لأن بها ${subject._count.children} مواد فرعية. احذفها أولاً.`
                        : 'سيتم حذف المادة وجميع الدروس المرتبطة بها. هذا الإجراء لا يمكن التراجع عنه.'}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete(subject.id)}
                      disabled={!!(subject._count?.children && subject._count.children > 0)}
                      className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
                    >
                      حذف
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Footer: topics + expand toggle */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex gap-3 text-xs text-gray-400 dark:text-gray-500">
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="font-medium text-gray-600 dark:text-gray-400">
                  {subject._count?.topics || 0}
                </span>
                درس
              </span>
              {subject._count?.materials !== undefined && (
                <span className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  <span className="font-medium text-gray-600 dark:text-gray-400">
                    {subject._count.materials}
                  </span>
                  مادة إضافية
                </span>
              )}
            </div>
            <span className="text-[10px] text-gray-400 dark:text-gray-500">
              ترتيب: {subject.orderIndex}
            </span>
          </div>

          {/* Expand button for subjects with children */}
          {hasChildren && (
            <button
              onClick={onToggleExpand}
              className="flex items-center justify-center gap-2 w-full mt-3 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 text-sm text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 rounded-b-xl py-2.5 transition-colors"
            >
              <motion.div
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-4 h-4" />
              </motion.div>
              <span className="font-medium">
                {expanded ? 'إخفاء التفرعات' : `عرض التفرعات (${subject.children?.length || 0})`}
              </span>
            </button>
          )}
        </CardContent>

        {/* Expanded children */}
        <AnimatePresence>
          {expanded && hasChildren && subject.children && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="px-5 pb-4">
                {/* Tree connector line */}
                <div className="relative">
                  <div className="absolute right-[18px] top-0 bottom-0 w-px bg-gradient-to-b from-violet-300 dark:from-violet-700 to-transparent" />
                  <div className="space-y-2">
                    {subject.children!.map((child, childIdx) => (
                      <SubjectChildItem
                        key={child.id}
                        child={child}
                        index={childIdx}
                        parentName={subject.name}
                        onEdit={onEdit}
                        onDelete={onDelete}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

// ── Child Subject Item ─────────────────────────────────────────
function SubjectChildItem({
  child,
  index,
  parentName,
  onEdit,
  onDelete,
}: {
  child: Subject;
  index: number;
  parentName: string;
  onEdit: (s: Subject) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05, duration: 0.2 }}
      className="group relative"
    >
      <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 pr-10 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
        {/* Tree connector dot */}
        <div className="absolute right-[14px] top-1/2 -translate-y-1/2 w-[7px] h-[7px] rounded-full bg-violet-400 dark:bg-violet-500 ring-2 ring-white dark:ring-gray-800" />

        {/* Child info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-sm truncate">
              {child.name}
            </h4>
            {child.isCore && (
              <Star className="w-3 h-3 text-amber-500 shrink-0" />
            )}
          </div>
          {child.nameEn && (
            <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate" dir="ltr">
              {child.nameEn}
            </p>
          )}
          <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-400 dark:text-gray-500">
            <span>تابعة لـ: {parentName}</span>
            {child._count?.topics !== undefined && (
              <span className="flex items-center gap-0.5">
                <BookOpen className="w-3 h-3" />
                {child._count.topics} درس
              </span>
            )}
          </div>
        </div>

        {/* Child actions */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-violet-500 hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950"
            onClick={() => onEdit(child)}
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent dir="rtl">
              <AlertDialogHeader>
                <AlertDialogTitle>حذف المادة الفرعية؟</AlertDialogTitle>
                <AlertDialogDescription>
                  سيتم حذف المادة الفرعية &quot;{child.name}&quot; وجميع الدروس المرتبطة بها.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(child.id)}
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
}

// ── Helper ─────────────────────────────────────────────────────
function parseGrades(gradesStr: string): string[] {
  try { return JSON.parse(gradesStr); }
  catch { return []; }
}
