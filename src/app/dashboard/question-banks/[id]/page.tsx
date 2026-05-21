'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { ArrowRight, Plus, Trash2, CheckCircle, XCircle, HelpCircle, Sparkles, Upload, FileText, Loader2, Pencil, Search, BookOpen, ClipboardPaste, FilePlus } from 'lucide-react';
import { toast } from 'sonner';

interface Question {
  id: string;
  type: string;
  text: string;
  choices?: string;
  correctAnswer: string;
  rubric?: string | null;
  maxScore?: number;
  topic?: string;
  difficulty?: string;
  orderIndex: number;
}

interface CurriculumItem {
  id: string;
  subjectId: string;
  grade: string;
  title: string;
  pdfFileName: string;
  fileSize?: number;
  subject: { id: string; name: string; nameEn?: string };
}

interface Bank {
  id: string;
  name: string;
  subject: string;
  subjectId?: string;
  grade?: string;
  questions: Question[];
  _count?: { questions: number; exams: number };
}

export default function QuestionBankDetailPage() {
  const params = useParams();
  const bankId = params.id as string;
  const [bank, setBank] = useState<Bank | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editForm, setEditForm] = useState({
    type: 'true_false',
    text: '',
    choices: [''] as string[],
    correctAnswer: '',
    rubric: '',
    maxScore: '5',
    topic: '',
    difficulty: '',
  });
  const [form, setForm] = useState({
    type: 'true_false',
    text: '',
    choices: [''] as string[],
    correctAnswer: '',
    rubric: '',
    maxScore: '5',
    topic: '',
    difficulty: '',
  });

  // AI Generation State
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiText, setAiText] = useState('');
  const [aiTfCount, setAiTfCount] = useState('10');
  const [aiMcCount, setAiMcCount] = useState('10');
  const [aiDifficulty, setAiDifficulty] = useState('mixed');
  const [aiTopic, setAiTopic] = useState('');
  const [aiMcChoices, setAiMcChoices] = useState('4');
  const [aiUnique, setAiUnique] = useState(true);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiProgress, setAiProgress] = useState('');
  const [aiPreview, setAiPreview] = useState<any[]>([]);
  const [aiPreviewOpen, setAiPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Curriculum Integration State
  const [aiSource, setAiSource] = useState<'curriculum' | 'upload' | 'curriculum_plus_upload' | 'text'>('upload');
  const [curriculumPdf, setCurriculumPdf] = useState<CurriculumItem | null>(null);
  const [curriculumLoading, setCurriculumLoading] = useState(false);

  const fetchBank = useCallback(async () => {
    try {
      const res = await fetch(`/api/question-banks/${bankId}`);
      if (res.ok) {
        const data = await res.json();
        setBank(data);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل البنك');
    }
    setLoading(false);
  }, [bankId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/question-banks/${bankId}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setBank(data);
        }
      } catch {
        if (!cancelled) toast.error('حدث خطأ أثناء تحميل البنك');
      }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [bankId]);

  const parseChoices = (choices: string | null | undefined): string[] => {
    if (!choices) return [];
    try {
      const parsed = JSON.parse(choices);
      if (Array.isArray(parsed)) return parsed;
      return [];
    } catch {
      return [];
    }
  };

  const handleCreate = async () => {
    if (!form.text || !form.correctAnswer) return toast.error('السؤال والإجابة الصحيحة مطلوبان');
    try {
      const payload: any = {
        bankId,
        type: form.type,
        text: form.text,
        correctAnswer: form.correctAnswer,
        topic: form.topic || null,
        difficulty: form.difficulty || null,
      };
      if (form.type === 'multiple_choice') {
        const validChoices = form.choices.filter(c => c.trim());
        if (validChoices.length < 2) return toast.error('أدخل اختيارين على الأقل');
        payload.choices = validChoices;
      }
      if (form.type === 'essay') {
        payload.maxScore = parseFloat(form.maxScore) || 5;
        payload.rubric = form.rubric || null;
      }
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success('تمت إضافة السؤال بنجاح');
        setDialogOpen(false);
        setForm({ type: 'true_false', text: '', choices: [''], correctAnswer: '', rubric: '', maxScore: '5', topic: '', difficulty: '' });
        fetchBank();
      } else {
        toast.error('فشل في إضافة السؤال');
      }
    } catch {
      toast.error('حدث خطأ أثناء إضافة السؤال');
    }
  };

  const handleDelete = async (qId: string) => {
    try {
      const res = await fetch(`/api/questions/${qId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف السؤال');
        fetchBank();
      } else {
        toast.error('فشل في حذف السؤال');
      }
    } catch {
      toast.error('حدث خطأ أثناء حذف السؤال');
    }
  };

  const openEditDialog = (question: Question) => {
    const choices = parseChoices(question.choices);
    setEditingQuestion(question);
    setEditForm({
      type: question.type,
      text: question.text,
      choices: choices.length > 0 ? choices : [''],
      correctAnswer: question.correctAnswer,
      topic: question.topic || '',
      difficulty: question.difficulty || '',
    });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!editingQuestion || !editForm.text || !editForm.correctAnswer) {
      return toast.error('السؤال والإجابة الصحيحة مطلوبان');
    }
    try {
      const payload: any = {
        type: editForm.type,
        text: editForm.text,
        correctAnswer: editForm.correctAnswer,
        topic: editForm.topic || null,
        difficulty: editForm.difficulty || null,
      };
      if (editForm.type === 'multiple_choice') {
        const validChoices = editForm.choices.filter(c => c.trim());
        if (validChoices.length < 2) return toast.error('أدخل اختيارين على الأقل');
        payload.choices = validChoices;
      }
      const res = await fetch(`/api/questions/${editingQuestion.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success('تم تعديل السؤال بنجاح');
        setEditOpen(false);
        setEditingQuestion(null);
        fetchBank();
      } else {
        toast.error('فشل في تعديل السؤال');
      }
    } catch {
      toast.error('حدث خطأ أثناء تعديل السؤال');
    }
  };

  const handleAIGenerate = async () => {
    const hasCurriculum = curriculumPdf && (aiSource === 'curriculum' || aiSource === 'curriculum_plus_upload');
    const needsFileOrText = !hasCurriculum;

    if (needsFileOrText && !aiFile && !aiText.trim()) {
      return toast.error('يرجى رفع ملف أو إدخال نص أو استخدام المنهج الدراسي');
    }

    if (aiSource === 'curriculum_plus_upload' && !curriculumPdf) {
      return toast.error('المنهج الدراسي غير متاح لهذه المادة');
    }

    const tf = parseInt(aiTfCount) || 0;
    const mc = parseInt(aiMcCount) || 0;
    if (tf === 0 && mc === 0) {
      return toast.error('يرجى تحديد عدد أسئلة واحد على الأقل');
    }

    setAiGenerating(true);
    setAiProgress('جاري تحليل المحتوى وتوليد الأسئلة بالذكاء الاصطناعي...');

    try {
      const formData = new FormData();
      formData.append('bankId', bankId);
      formData.append('tfCount', String(tf));
      formData.append('mcCount', String(mc));
      formData.append('difficulty', aiDifficulty);
      formData.append('mcChoices', String(parseInt(aiMcChoices) || 4));
      formData.append('unique', String(aiUnique));

      if (aiTopic.trim()) {
        formData.append('topic', aiTopic.trim());
      }

      // If using curriculum, fetch its PDF and send as file
      if (hasCurriculum) {
        setAiProgress('جاري تحميل المنهج الدراسي...');
        const pdfRes = await fetch(`/api/subject-curriculum/${curriculumPdf.id}`);
        if (!pdfRes.ok) {
          toast.error('فشل في تحميل المنهج الدراسي');
          setAiGenerating(false);
          setAiProgress('');
          return;
        }
        const pdfBlob = await pdfRes.blob();
        const pdfFile = new File([pdfBlob], curriculumPdf.pdfFileName, { type: 'application/pdf' });
        formData.append('file', pdfFile);
      }

      // If curriculum_plus_upload mode with extra file, extract text from it
      if (aiSource === 'curriculum_plus_upload' && aiFile) {
        const fileName = aiFile.name.toLowerCase();
        if (fileName.endsWith('.txt')) {
          const textContent = await aiFile.text();
          formData.append('text', textContent);
        } else {
          // For non-text files, just note them - the curriculum PDF is the primary source
          // The backend will use the curriculum PDF as the main content
        }
      }

      // Upload-only mode
      if (aiSource === 'upload' && aiFile) {
        formData.append('file', aiFile);
      }

      // Text-only mode
      if (aiText.trim()) {
        formData.append('text', aiText.trim());
      }

      setAiProgress('جاري تحليل المحتوى وتوليد الأسئلة بالذكاء الاصطناعي...');

      const controller = new AbortController();
      const fetchTimeout = setTimeout(() => controller.abort(), 180000); // 3 min client timeout

      const res = await fetch('/api/questions/generate', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(fetchTimeout);

      const data = await res.json();

      if (res.ok && data.success) {
        const savedCount = data.count || (data.questions?.length || 0);
        if (savedCount > 0) {
          toast.success(`تم توليد ${savedCount} سؤال بنجاح وإضافتها لبنك الأسئلة!`);
          setAiDialogOpen(false);
          resetAiForm();
          fetchBank();
        } else {
          toast.warning('لم يتم توليد أي أسئلة من المحتوى المرفق. جرب محتوى مختلف أو أكثر تفصيلاً.');
        }
      } else {
        toast.error(data.error || 'حدث خطأ أثناء توليد الأسئلة');
      }
    } catch (error: any) {
      toast.error('حدث خطأ: ' + (error.message || 'خطأ غير معروف'));
    } finally {
      setAiGenerating(false);
      setAiProgress('');
    }
  };

  const handleAiConfirmSave = () => {
    setAiPreviewOpen(false);
    setAiPreview([]);
    setAiDialogOpen(false);
    resetAiForm();
    fetchBank();
    toast.success('تم حفظ الأسئلة في بنك الأسئلة بنجاح!');
  };

  const resetAiForm = () => {
    setAiFile(null);
    setAiText('');
    setAiTfCount('10');
    setAiMcCount('10');
    setAiDifficulty('mixed');
    setAiTopic('');
    setAiMcChoices('4');
    setAiUnique(true);
    setAiSource('upload');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Fetch curriculum when AI dialog opens
  useEffect(() => {
    if (!aiDialogOpen || !bank) return;
    setCurriculumLoading(true);
    setCurriculumPdf(null);
    const grade = bank.grade;
    if (!grade) {
      setCurriculumLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/subject-curriculum?grade=${encodeURIComponent(grade)}`);
        if (!res.ok || cancelled) {
          setCurriculumLoading(false);
          return;
        }
        const curricula: CurriculumItem[] = await res.json();
        if (cancelled) return;
        // Find curriculum matching the bank's subjectId
        const match = curricula.find(c => c.subjectId === bank.subjectId);
        if (match) {
          setCurriculumPdf(match);
          // Auto-select curriculum if available
          setAiSource('curriculum');
        } else if (curricula.length > 0) {
          // If no exact match but other curricula exist for this grade, show the first
          setCurriculumPdf(null);
        }
      } catch {
        // Silent fail - curriculum is optional
      } finally {
        if (!cancelled) setCurriculumLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [aiDialogOpen, bank?.grade, bank?.subjectId]);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.name.endsWith('.pdf') || file.name.endsWith('.docx') || file.name.endsWith('.doc') || file.name.endsWith('.txt')) {
        setAiFile(file);
      } else {
        toast.error('يرجى رفع ملف PDF أو Word أو نصي');
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <div className="h-40 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  if (!bank) {
    return <div className="text-center py-16 text-gray-400">بنك الأسئلة غير موجود</div>;
  }

  const tfCount = bank.questions.filter(q => q.type === 'true_false').length;
  const mcCount = bank.questions.filter(q => q.type === 'multiple_choice').length;
  const essayCount = bank.questions.filter(q => q.type === 'essay').length;

  const filteredQuestions = bank.questions.filter(q => {
    const query = searchQuery.toLowerCase();
    return (
      q.text.toLowerCase().includes(query) ||
      (q.topic && q.topic.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="rounded-xl">
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>

      <Card className="border-0 bg-gradient-to-l from-teal-500 to-emerald-600 text-white">
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold mb-1">{bank.name}</h1>
          <div className="flex flex-wrap gap-3 mt-3 text-sm text-blue-100">
            <span>المادة: {bank.subject}</span>
            {bank.grade && <span>الصف: {bank.grade}</span>}
          </div>
          <div className="flex gap-4 mt-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{bank.questions.length}</div>
              <div className="text-xs text-blue-100">إجمالي الأسئلة</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{tfCount}</div>
              <div className="text-xs text-blue-100">صح وخطأ</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{mcCount}</div>
              <div className="text-xs text-blue-100">اختيار متعدد</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{essayCount}</div>
              <div className="text-xs text-blue-100">مقالية</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-bold text-gray-900">الأسئلة</h2>
        <div className="flex items-center gap-2">
          {/* AI Generate Button */}
          <Button
            onClick={() => setAiDialogOpen(true)}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl gap-2 shadow-lg shadow-purple-200"
          >
            <Sparkles className="w-4 h-4" />
            توليد بالذكاء الاصطناعي
          </Button>
          <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
            <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-right">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                  </div>
                  توليد أسئلة بالذكاء الاصطناعي
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-2">
                {/* Source Selector */}
                <div>
                  <Label className="text-sm font-semibold text-gray-700 mb-2 block">مصدر المحتوى</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAiSource('curriculum')}
                      disabled={!curriculumPdf && !curriculumLoading}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-right transition-all ${
                        aiSource === 'curriculum'
                          ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300'
                          : curriculumPdf
                            ? 'border-gray-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/50'
                            : 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <BookOpen className={`w-4 h-4 flex-shrink-0 ${aiSource === 'curriculum' ? 'text-emerald-600' : 'text-gray-400'}`} />
                      <div className="min-w-0">
                        <div className={`text-xs font-bold ${aiSource === 'curriculum' ? 'text-emerald-700' : 'text-gray-600'}`}>المنهج الدراسي</div>
                        <div className="text-[10px] text-gray-400 truncate">
                          {curriculumLoading ? 'جاري التحقق...' : curriculumPdf ? curriculumPdf.title : 'غير متاح'}
                        </div>
                      </div>
                      {curriculumPdf && aiSource === 'curriculum' && (
                        <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mr-auto" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAiSource('upload')}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-right transition-all ${
                        aiSource === 'upload'
                          ? 'border-purple-400 bg-purple-50 ring-2 ring-purple-300'
                          : 'border-gray-200 bg-white hover:border-purple-300 hover:bg-purple-50/50'
                      }`}
                    >
                      <Upload className={`w-4 h-4 flex-shrink-0 ${aiSource === 'upload' ? 'text-purple-600' : 'text-gray-400'}`} />
                      <div className="min-w-0">
                        <div className={`text-xs font-bold ${aiSource === 'upload' ? 'text-purple-700' : 'text-gray-600'}`}>رفع ملف</div>
                        <div className="text-[10px] text-gray-400">PDF, Word, نصي</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAiSource('curriculum_plus_upload')}
                      disabled={!curriculumPdf && !curriculumLoading}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-right transition-all ${
                        aiSource === 'curriculum_plus_upload'
                          ? 'border-teal-400 bg-teal-50 ring-2 ring-teal-300'
                          : curriculumPdf
                            ? 'border-gray-200 bg-white hover:border-teal-300 hover:bg-teal-50/50'
                            : 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <FilePlus className={`w-4 h-4 flex-shrink-0 ${aiSource === 'curriculum_plus_upload' ? 'text-teal-600' : 'text-gray-400'}`} />
                      <div className="min-w-0">
                        <div className={`text-xs font-bold ${aiSource === 'curriculum_plus_upload' ? 'text-teal-700' : 'text-gray-600'}`}>المنهج + ملف مرفوع</div>
                        <div className="text-[10px] text-gray-400 truncate">
                          {curriculumLoading ? '...' : curriculumPdf ? 'منهج + ملف إضافي' : 'المنهج غير متاح'}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAiSource('text')}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-right transition-all ${
                        aiSource === 'text'
                          ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-300'
                          : 'border-gray-200 bg-white hover:border-amber-300 hover:bg-amber-50/50'
                      }`}
                    >
                      <ClipboardPaste className={`w-4 h-4 flex-shrink-0 ${aiSource === 'text' ? 'text-amber-600' : 'text-gray-400'}`} />
                      <div className="min-w-0">
                        <div className={`text-xs font-bold ${aiSource === 'text' ? 'text-amber-700' : 'text-gray-600'}`}>الصق النص</div>
                        <div className="text-[10px] text-gray-400">لصق مباشر</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Curriculum info card */}
                {curriculumPdf && (aiSource === 'curriculum' || aiSource === 'curriculum_plus_upload') && (
                  <div className="flex items-center gap-3 p-3 bg-gradient-to-l from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-emerald-800 truncate">{curriculumPdf.title}</div>
                      <div className="text-xs text-emerald-600 mt-0.5">
                        {curriculumPdf.pdfFileName}
                        {curriculumPdf.fileSize && (
                          <span className="mr-2">({(curriculumPdf.fileSize / 1024).toFixed(0)} كيلوبايت)</span>
                        )}
                      </div>
                    </div>
                    <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  </div>
                )}

                {/* No curriculum warning */}
                {!curriculumPdf && !curriculumLoading && (aiSource === 'curriculum' || aiSource === 'curriculum_plus_upload') && (
                  <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <HelpCircle className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-amber-800">المنهج الدراسي غير متاح</div>
                      <div className="text-xs text-amber-600 mt-0.5">لم يتم رفع منهج لهذه المادة في هذا الصف بعد. يمكنك رفع ملف يدوياً أو لصق النص.</div>
                    </div>
                  </div>
                )}

                {/* File Upload Area - shown for upload and curriculum_plus_upload modes */}
                {(aiSource === 'upload' || aiSource === 'curriculum_plus_upload') && (
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                    aiFile ? 'border-purple-300 bg-purple-50' : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50/50'
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.doc,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setAiFile(e.target.files[0]);
                      }
                    }}
                  />
                  {aiFile ? (
                    <div className="space-y-2">
                      <FileText className="w-10 h-10 text-purple-600 mx-auto" />
                      <p className="font-medium text-purple-700 text-sm">{aiFile.name}</p>
                      <p className="text-xs text-gray-400">{(aiFile.size / 1024).toFixed(1)} كيلوبايت</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAiFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        إزالة الملف
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="w-10 h-10 text-gray-400 mx-auto" />
                      <p className="text-sm text-gray-500">اسحب الملف هنا أو انقر للاختيار</p>
                      <p className="text-xs text-gray-400">PDF, DOCX, DOC, TXT</p>
                    </div>
                  )}
                </div>
                )}

                {aiSource === 'curriculum_plus_upload' && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-xs text-gray-400">+ المنهج الدراسي</span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                )}

                {/* Text Input - shown for text mode only */}
                {aiSource === 'text' && (
                  <div>
                    <Label>ألصق النص التعليمي</Label>
                    <Textarea
                      value={aiText}
                      onChange={e => setAiText(e.target.value)}
                      rows={4}
                      placeholder="الصق النص التعليمي هنا لاستخراج الأسئلة منه..."
                      className="mt-1"
                    />
                  </div>
                )}

                {/* Divider */}
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-xs font-bold text-indigo-600">1</span>
                    عدد وأنواع الأسئلة
                  </h3>
                </div>

                {/* Question counts */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm">عدد أسئلة صح/خطأ</Label>
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      value={aiTfCount}
                      onChange={e => setAiTfCount(e.target.value)}
                      className="mt-1"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">عدد أسئلة اختيار متعدد</Label>
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      value={aiMcCount}
                      onChange={e => setAiMcCount(e.target.value)}
                      className="mt-1"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* Number of choices for MCQ */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm">عدد الخيارات لكل سؤال اختيار</Label>
                    <Select value={aiMcChoices} onValueChange={setAiMcChoices}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3 خيارات</SelectItem>
                        <SelectItem value="4">4 خيارات</SelectItem>
                        <SelectItem value="5">5 خيارات</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-sm">موضوع الأسئلة (اختياري)</Label>
                    <Input
                      value={aiTopic}
                      onChange={e => setAiTopic(e.target.value)}
                      className="mt-1"
                      placeholder="مثال: الكيمياء العضوية"
                    />
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-xs font-bold text-indigo-600">2</span>
                    مستوى الصعوبة
                  </h3>
                </div>

                {/* Difficulty Selection */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: 'mixed', label: 'مختلط', desc: 'سهل + متوسط + صعب', color: 'border-gray-300 bg-white' },
                    { value: 'easy', label: 'سهل', desc: 'أسئلة بسيطة', color: 'border-green-300 bg-green-50' },
                    { value: 'medium', label: 'متوسط', desc: 'أسئلة متوسطة', color: 'border-yellow-300 bg-yellow-50' },
                    { value: 'hard', label: 'صعب', desc: 'أسئلة متقدمة', color: 'border-red-300 bg-red-50' },
                  ].map(d => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setAiDifficulty(d.value)}
                      className={`p-2.5 rounded-xl border-2 text-center transition-all ${
                        aiDifficulty === d.value
                          ? d.color + ' ring-2 ring-purple-400 shadow-md scale-105'
                          : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="text-xs font-bold">{d.label}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5">{d.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Divider */}
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-xs font-bold text-indigo-600">3</span>
                    خيارات متقدمة
                  </h3>
                </div>

                {/* Unique toggle */}
                <div className="flex items-center justify-between p-3 bg-gradient-to-l from-purple-50 to-indigo-50 rounded-xl border border-purple-200">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">أسئلة فريدة لكل طالب</div>
                    <div className="text-xs text-gray-500 mt-0.5">عند تفعيل هذا الخيار، سيتم صياغة كل سؤال بشكل فريد لضمان عدم التكرار بين النماذج</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiUnique(!aiUnique)}
                    className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${
                      aiUnique ? 'bg-purple-600' : 'bg-gray-300'
                    }`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                      aiUnique ? 'right-0.5' : 'right-6'
                    }`} />
                  </button>
                </div>

                {/* Progress */}
                {aiGenerating && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-purple-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {aiProgress}
                    </div>
                    <Progress value={50} className="h-2" />
                  </div>
                )}

                {/* Generate Button */}
                <Button
                  onClick={handleAIGenerate}
                  disabled={aiGenerating || (() => {
                    if (aiSource === 'curriculum') return !curriculumPdf;
                    if (aiSource === 'upload') return !aiFile;
                    if (aiSource === 'curriculum_plus_upload') return !curriculumPdf;
                    if (aiSource === 'text') return !aiText.trim();
                    return true;
                  })()}
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl gap-2 disabled:opacity-50 h-11 text-base"
                >
                  {aiGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري التوليد...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      توليد الأسئلة ({parseInt(aiTfCount || '0') + parseInt(aiMcCount || '0')} سؤال)
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* AI Preview Dialog */}
          <Dialog open={aiPreviewOpen} onOpenChange={setAiPreviewOpen}>
            <DialogContent dir="rtl" className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-right">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  معاينة الأسئلة المولدة ({aiPreview.length} سؤال)
                </DialogTitle>
              </DialogHeader>
              <ScrollArea className="flex-1 -mx-6 px-6">
                <div className="space-y-3">
                  {aiPreview.map((q: any, i: number) => {
                    let choices: any[] = [];
                    try {
                      choices = typeof q.choices === 'string' ? JSON.parse(q.choices || '[]') : (q.choices || []);
                    } catch { choices = []; }
                    return (
                      <Card key={i} className="border shadow-sm">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-xs font-bold text-purple-700">{i + 1}</span>
                            <Badge variant={q.type === 'true_false' ? 'secondary' : 'default'} className="text-xs">
                              {q.type === 'true_false' ? 'صح/خطأ' : 'اختيار متعدد'}
                            </Badge>
                            {q.difficulty && (
                              <Badge variant="outline" className="text-xs">
                                {q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'medium' ? 'متوسط' : 'صعب'}
                              </Badge>
                            )}
                            {q.topic && <Badge variant="outline" className="text-xs">{q.topic}</Badge>}
                          </div>
                          <p className="text-sm font-medium text-gray-900 mb-2">{q.text || q.questionText}</p>
                          {choices.length > 0 && (
                            <div className="grid grid-cols-2 gap-1 mb-1">
                              {choices.map((c: string, ci: number) => (
                                <div key={ci} className={`text-xs px-2 py-1 rounded-md ${String(q.correctAnswer) === String(ci) ? 'bg-green-50 text-green-700 font-medium' : 'bg-gray-50 text-gray-600'}`}>
                                  {String.fromCharCode(65 + ci)}. {c}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="text-xs text-green-600 flex items-center gap-1 mt-1">
                            <CheckCircle className="w-3 h-3" />
                            الإجابة: {q.type === 'true_false' ? (String(q.correctAnswer) === 'true' ? 'صح' : 'خطأ') : `الخيار ${String.fromCharCode(65 + parseInt(String(q.correctAnswer)))}`}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </ScrollArea>
              <div className="flex gap-3 mt-4 pt-4 border-t">
                <Button onClick={handleAiConfirmSave} className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-xl gap-2">
                  <CheckCircle className="w-4 h-4" />
                  تأكيد وحفظ الكل ({aiPreview.length} سؤال)
                </Button>
                <Button variant="outline" onClick={() => { setAiPreviewOpen(false); setAiPreview([]); }} className="rounded-xl">
                  إلغاء
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Manual Add Button */}
          <Button
            onClick={() => setDialogOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 rounded-xl gap-2"
          >
            <Plus className="w-4 h-4" />
            إضافة سؤال
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent dir="rtl" className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إضافة سؤال جديد</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>نوع السؤال</Label>
                  <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true_false">صح وخطأ</SelectItem>
                      <SelectItem value="multiple_choice">اختيار متعدد</SelectItem>
                      <SelectItem value="essay">سؤال مقالي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>نص السؤال</Label>
                  <Textarea value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} rows={3} placeholder="أدخل نص السؤال" />
                </div>

                {form.type === 'essay' && (
                  <>
                    <div>
                      <Label>الإجابة النموذجية</Label>
                      <Textarea value={form.correctAnswer} onChange={e => setForm({ ...form, correctAnswer: e.target.value })} rows={4} placeholder="أدخل الإجابة النموذجية" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>الدرجة القصوى</Label>
                        <Input type="number" min="1" max="20" value={form.maxScore} onChange={e => setForm({ ...form, maxScore: e.target.value })} />
                      </div>
                      <div>
                        <Label>معايير التقييم (اختياري)</Label>
                        <Input value={form.rubric} onChange={e => setForm({ ...form, rubric: e.target.value })} placeholder="مثال: الدقة، الشمولية، الترتيب" />
                      </div>
                    </div>
                  </>
                )}

                {form.type === 'true_false' && (
                  <div>
                    <Label>الإجابة الصحيحة</Label>
                    <Select value={form.correctAnswer} onValueChange={v => setForm({ ...form, correctAnswer: v })}>
                      <SelectTrigger><SelectValue placeholder="اختر الإجابة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">صح</SelectItem>
                        <SelectItem value="false">خطأ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {form.type === 'multiple_choice' && (
                  <>
                    <div>
                      <Label>الخيارات</Label>
                      <div className="space-y-2 mt-2">
                        {form.choices.map((choice, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="text-sm text-gray-400 w-6">{String.fromCharCode(65 + idx)}</span>
                            <Input
                              value={choice}
                              onChange={e => {
                                const newChoices = [...form.choices];
                                newChoices[idx] = e.target.value;
                                setForm({ ...form, choices: newChoices });
                              }}
                              placeholder={`الخيار ${idx + 1}`}
                            />
                            {form.choices.length > 2 && (
                              <Button variant="ghost" size="icon" onClick={() => setForm({ ...form, choices: form.choices.filter((_, i) => i !== idx) })}>
                                <XCircle className="w-4 h-4 text-red-400" />
                              </Button>
                            )}
                          </div>
                        ))}
                        {form.choices.length < 6 && (
                          <Button variant="outline" size="sm" onClick={() => setForm({ ...form, choices: [...form.choices, ''] })} className="w-full gap-1">
                            <Plus className="w-3 h-3" /> إضافة خيار
                          </Button>
                        )}
                      </div>
                    </div>
                    <div>
                      <Label>رقم الإجابة الصحيحة</Label>
                      <Input
                        type="number"
                        min="0"
                        max={form.choices.length - 1}
                        value={form.correctAnswer}
                        onChange={e => setForm({ ...form, correctAnswer: e.target.value })}
                        placeholder="0 = الخيار الأول"
                      />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>الموضوع (اختياري)</Label>
                    <Input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} placeholder="مثال: الفيزياء" />
                  </div>
                  <div>
                    <Label>الصعوبة (اختياري)</Label>
                    <Select value={form.difficulty} onValueChange={v => setForm({ ...form, difficulty: v })}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">سهل</SelectItem>
                        <SelectItem value="medium">متوسط</SelectItem>
                        <SelectItem value="hard">صعب</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button onClick={handleCreate} className="w-full bg-teal-600 hover:bg-teal-700 rounded-xl">إضافة السؤال</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Question Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل السؤال</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>نوع السؤال</Label>
              <Select value={editForm.type} onValueChange={v => setEditForm({ ...editForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true_false">صح وخطأ</SelectItem>
                  <SelectItem value="multiple_choice">اختيار متعدد</SelectItem>
                  <SelectItem value="essay">سؤال مقالي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>نص السؤال</Label>
              <Textarea value={editForm.text} onChange={e => setEditForm({ ...editForm, text: e.target.value })} rows={3} placeholder="أدخل نص السؤال" />
            </div>

            {editForm.type === 'essay' && (
              <>
                <div>
                  <Label>الإجابة النموذجية</Label>
                  <Textarea value={editForm.correctAnswer} onChange={e => setEditForm({ ...editForm, correctAnswer: e.target.value })} rows={4} placeholder="أدخل الإجابة النموذجية" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>الدرجة القصوى</Label>
                    <Input type="number" min="1" max="20" value={editForm.maxScore} onChange={e => setEditForm({ ...editForm, maxScore: e.target.value })} />
                  </div>
                  <div>
                    <Label>معايير التقييم (اختياري)</Label>
                    <Input value={editForm.rubric} onChange={e => setEditForm({ ...editForm, rubric: e.target.value })} placeholder="مثال: الدقة، الشمولية" />
                  </div>
                </div>
              </>
            )}

            {editForm.type === 'true_false' && (
              <div>
                <Label>الإجابة الصحيحة</Label>
                <Select value={editForm.correctAnswer} onValueChange={v => setEditForm({ ...editForm, correctAnswer: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر الإجابة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">صح</SelectItem>
                    <SelectItem value="false">خطأ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {editForm.type === 'multiple_choice' && (
              <>
                <div>
                  <Label>الخيارات</Label>
                  <div className="space-y-2 mt-2">
                    {editForm.choices.map((choice, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-sm text-gray-400 w-6">{String.fromCharCode(65 + idx)}</span>
                        <Input
                          value={choice}
                          onChange={e => {
                            const newChoices = [...editForm.choices];
                            newChoices[idx] = e.target.value;
                            setEditForm({ ...editForm, choices: newChoices });
                          }}
                          placeholder={`الخيار ${idx + 1}`}
                        />
                        {editForm.choices.length > 2 && (
                          <Button variant="ghost" size="icon" onClick={() => setEditForm({ ...editForm, choices: editForm.choices.filter((_, i) => i !== idx) })}>
                            <XCircle className="w-4 h-4 text-red-400" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {editForm.choices.length < 6 && (
                      <Button variant="outline" size="sm" onClick={() => setEditForm({ ...editForm, choices: [...editForm.choices, ''] })} className="w-full gap-1">
                        <Plus className="w-3 h-3" /> إضافة خيار
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <Label>رقم الإجابة الصحيحة</Label>
                  <Input
                    type="number"
                    min="0"
                    max={editForm.choices.length - 1}
                    value={editForm.correctAnswer}
                    onChange={e => setEditForm({ ...editForm, correctAnswer: e.target.value })}
                    placeholder="0 = الخيار الأول"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>الموضوع (اختياري)</Label>
                <Input value={editForm.topic} onChange={e => setEditForm({ ...editForm, topic: e.target.value })} placeholder="مثال: الفيزياء" />
              </div>
              <div>
                <Label>الصعوبة (اختياري)</Label>
                <Select value={editForm.difficulty} onValueChange={v => setEditForm({ ...editForm, difficulty: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">سهل</SelectItem>
                    <SelectItem value="medium">متوسط</SelectItem>
                    <SelectItem value="hard">صعب</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={handleEdit} className="w-full bg-teal-600 hover:bg-teal-700 rounded-xl">حفظ التعديلات</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Questions List */}
      {bank.questions.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="البحث في الأسئلة..."
            className="pr-9 rounded-xl"
          />
        </div>
      )}

      <ScrollArea className="max-h-[60vh]">
        <div className="space-y-3">
          {bank.questions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>لا توجد أسئلة في هذا البنك</p>
              <p className="text-sm mt-1">أضف أسئلة يدوياً أو استخدم الذكاء الاصطناعي للتوليد</p>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>لا توجد نتائج مطابقة</p>
              <p className="text-sm mt-1">جرب البحث بكلمات أخرى</p>
            </div>
          ) : (
            filteredQuestions.map((q, i) => {
              const choices = parseChoices(q.choices);
              return (
                <motion.div key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 bg-white hover:shadow-md transition-all duration-200 group">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-500">
                          {q.orderIndex || i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={q.type === 'true_false' ? 'secondary' : 'default'} className="text-xs">
                              {q.type === 'true_false' ? 'صح/خطأ' : 'اختيار متعدد'}
                            </Badge>
                            {q.difficulty && (
                              <Badge variant="outline" className="text-xs">
                                {q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'medium' ? 'متوسط' : 'صعب'}
                              </Badge>
                            )}
                          </div>
                          <p className="text-gray-900 font-medium mb-2">{q.text}</p>
                          {choices.length > 0 && (
                            <div className="grid grid-cols-2 gap-1 mb-2">
                              {choices.map((c, ci) => (
                                <div key={ci} className={`text-xs px-2 py-1 rounded-md ${parseInt(q.correctAnswer) === ci ? 'bg-green-50 text-green-700 font-medium' : 'bg-gray-50 text-gray-500'}`}>
                                  {String.fromCharCode(65 + ci)}. {c}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            الإجابة: {q.type === 'true_false' ? (q.correctAnswer === 'true' ? 'صح' : 'خطأ') : `الخيار ${String.fromCharCode(65 + parseInt(q.correctAnswer || '0'))}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                            onClick={() => openEditDialog(q)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف السؤال؟</AlertDialogTitle>
                                <AlertDialogDescription>سيتم حذف هذا السؤال نهائياً.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(q.id)} className="bg-red-600 hover:bg-red-700">حذف</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
