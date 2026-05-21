'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  ScanLine, Upload, FileCheck, AlertCircle, Camera,
  CheckCircle, XCircle, MinusCircle, Loader2, Brain,
  FileText, BarChart3, Eye, Sparkles, QrCode, Zap,
  PenLine, Save, Trophy, Target, TrendingUp, MessageSquare,
  ThumbsUp, ArrowUpCircle, BookOpen, Star, RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';

interface ExamOption {
  id: string;
  title: string;
}

interface ModelOption {
  id: string;
  name: string;
  modelNumber?: number;
  questionCount?: number;
}

interface SheetRecord {
  id: string;
  examId: string;
  modelId: string;
  studentName?: string;
  status: string;
  createdAt: string;
  results?: { id: string; percentage: number; totalScore: number; maxScore: number }[];
}

interface OMRResult {
  id: string;
  studentName?: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  correctAnswers: number;
  wrongAnswers: number;
  unanswered: number;
  details: Array<{
    question: number;
    student_answer: string | number | null;
    correct_answer: string | number | null;
    is_correct: boolean;
    type: string;
  }>;
  visualizationPath?: string;
  detected_model?: {
    id?: string;
    name?: string;
    modelCode?: string;
    modelNumber?: number;
  } | null;
  detection_method?: string;
  model_name?: string;
}

// Essay grading interfaces
interface EssayExam {
  id: string;
  title: string;
  essayCount: number;
  essayMaxScore: number;
  bank?: { subject: string } | null;
  _count?: { models: number };
}

interface EssayQuestion {
  id: string;
  questionText: string;
  type: string;
  questionOrder: number;
  maxScore: number;
  rubric: string | null;
}

interface EssayGradeDetail {
  questionOrder: number;
  questionText: string;
  studentAnswer: string;
  maxScore: number;
  score: number;
  feedback: string;
  strengths: string;
  improvements: string;
}

interface EssayGradeResult {
  success: boolean;
  scores: Record<string, number>;
  totalEssayScore: number;
  maxEssayScore: number;
  details: EssayGradeDetail[];
  result: {
    id: string;
    totalScore: number;
    maxScore: number;
    percentage: number;
    gradeLabel: string;
    essayTotal: number;
    essayMax: number;
    objectiveScore: number;
    objectiveMax: number;
  };
  sheetId: string;
}

export default function GradingPage() {
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [sheets, setSheets] = useState<SheetRecord[]>([]);
  const [activeTab, setActiveTab] = useState('omr');

  // OMR state
  const [omrExamId, setOmrExamId] = useState('');
  const [omrStudentName, setOmrStudentName] = useState('');
  const [omrImage, setOmrImage] = useState<File | null>(null);
  const [omrPreview, setOmrPreview] = useState<string | null>(null);
  const [omrLoading, setOmrLoading] = useState(false);
  const [omrResult, setOmrResult] = useState<OMRResult | null>(null);
  const [showResultDialog, setShowResultDialog] = useState(false);
  const [omrError, setOmrError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual state
  const [form, setForm] = useState({
    examId: '',
    modelId: '',
    studentName: '',
    totalScore: '',
    maxScore: '30',
    correctAnswers: '',
    wrongAnswers: '',
    unanswered: '',
  });
  const [loading, setLoading] = useState(false);

  // ── Essay Grading State ──
  const [essayExams, setEssayExams] = useState<EssayExam[]>([]);
  const [essayModels, setEssayModels] = useState<ModelOption[]>([]);
  const [essayExamId, setEssayExamId] = useState('');
  const [essayModelId, setEssayModelId] = useState('');
  const [essayStudentName, setEssayStudentName] = useState('');
  const [essayQuestions, setEssayQuestions] = useState<EssayQuestion[]>([]);
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string>>({});
  const [essayGrading, setEssayGrading] = useState(false);
  const [essayProgress, setEssayProgress] = useState({ current: 0, total: 0 });
  const [essayResult, setEssayResult] = useState<EssayGradeResult | null>(null);
  const [essayError, setEssayError] = useState<string | null>(null);
  const [essayLoadingModels, setEssayLoadingModels] = useState(false);
  const [essayLoadingQuestions, setEssayLoadingQuestions] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/exams').then(r => r.json()),
      fetch('/api/grading/sheets').then(r => r.json()),
      fetch('/api/grading/essay-grade').then(r => r.json()),
    ]).then(([examsData, sheetsData, essayExamsData]) => {
      setExams(examsData || []);
      setSheets(sheetsData || []);
      setEssayExams(essayExamsData?.exams || []);
    }).catch(() => {});
  }, []);

  // ── OMR Handlers ──
  const handleOmrExamChange = async (examId: string) => {
    setOmrExamId(examId);
    if (!examId) { setModels([]); return; }
    const res = await fetch(`/api/exams/${examId}/models`);
    const data = await res.json();
    setModels(data?.models || []);
  };

  const handleManualExamChange = async (examId: string) => {
    setForm({ ...form, examId, modelId: '' });
    if (!examId) { setModels([]); return; }
    const res = await fetch(`/api/exams/${examId}/models`);
    const data = await res.json();
    setModels(data?.models || []);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار ملف صورة فقط');
      return;
    }
    setOmrImage(file);
    const reader = new FileReader();
    reader.onload = (ev) => setOmrPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleOmrGrade = async () => {
    if (!omrExamId) return toast.error('اختر الاختبار أولاً');
    if (!omrImage) return toast.error('اختر صورة ورقة الإجابة');

    setOmrLoading(true);
    setOmrResult(null);
    setOmrError(null);

    try {
      const formData = new FormData();
      formData.append('image', omrImage);
      formData.append('examId', omrExamId);
      if (omrStudentName) formData.append('studentName', omrStudentName);

      const res = await fetch('/api/grading/omr-grade', {
        method: 'POST',
        body: formData,
      });

      let data: any;
      try {
        data = await res.json();
      } catch (parseErr) {
        const msg = `فشل في قراءة استجابة الخادم (HTTP ${res.status}) — ${String(parseErr)}`;
        setOmrError(msg);
        toast.error(msg);
        setOmrLoading(false);
        return;
      }

      if (!res.ok) {
        const msg = data.error || `خطأ من الخادم (HTTP ${res.status})`;
        setOmrError(msg);
        toast.error(msg);
        setOmrLoading(false);
        return;
      }

      setOmrResult(data);
      setShowResultDialog(true);

      const method = data.detection_method;
      const modelName = data.model_name || data.detected_model?.name;
      if (method === 'qr_code') {
        toast.success(`تم التعرف على النموذج "${modelName}" عبر رمز QR — النسبة: ${data.percentage}%`);
      } else if (method === 'fallback_score') {
        toast.success(`تم تحديد النموذج "${modelName}" تلقائياً — النسبة: ${data.percentage}%`);
      } else {
        toast.success(`تم التصحيح بنجاح! النسبة: ${data.percentage}%`);
      }

      try {
        const sheetsRes = await fetch('/api/grading/sheets');
        setSheets(await sheetsRes.json());
      } catch {}

      setOmrImage(null);
      setOmrPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setOmrError(msg);
      toast.error(`حدث خطأ أثناء التصحيح: ${msg}`);
    }
    setOmrLoading(false);
  };

  const handleSubmit = async () => {
    if (!form.examId || !form.modelId) return toast.error('اختر الاختبار والنموذج');
    setLoading(true);
    try {
      const totalScore = parseFloat(form.totalScore) || 0;
      const maxScore = parseFloat(form.maxScore) || 30;
      const correct = parseInt(form.correctAnswers) || 0;
      const wrong = parseInt(form.wrongAnswers) || 0;
      const unanswered = parseInt(form.unanswered) || 0;

      const res = await fetch('/api/grading/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examId: form.examId,
          modelId: form.modelId,
          studentName: form.studentName || null,
          totalScore,
          maxScore,
          correctAnswers: correct,
          wrongAnswers: wrong,
          unanswered,
        }),
      });

      const result = await res.json();
      toast.success(`تم تسجيل النتيجة: ${result.percentage}%`);
      setForm({ examId: '', modelId: '', studentName: '', totalScore: '', maxScore: '30', correctAnswers: '', wrongAnswers: '', unanswered: '' });

      const sheetsRes = await fetch('/api/grading/sheets');
      setSheets(await sheetsRes.json());
    } catch {
      toast.error('حدث خطأ أثناء التسجيل');
    }
    setLoading(false);
  };

  // ── Essay Grading Handlers ──
  const handleEssayExamChange = async (examId: string) => {
    setEssayExamId(examId);
    setEssayModelId('');
    setEssayQuestions([]);
    setEssayAnswers({});
    setEssayResult(null);
    setEssayError(null);
    if (!examId) { setEssayModels([]); return; }

    setEssayLoadingModels(true);
    try {
      const res = await fetch(`/api/exams/${examId}/models`);
      const data = await res.json();
      setEssayModels(data?.models || []);
    } catch {
      toast.error('حدث خطأ في تحميل النماذج');
    }
    setEssayLoadingModels(false);
  };

  const handleEssayModelChange = async (modelId: string) => {
    setEssayModelId(modelId);
    setEssayQuestions([]);
    setEssayAnswers({});
    setEssayResult(null);
    setEssayError(null);
    if (!modelId) return;

    setEssayLoadingQuestions(true);
    try {
      const res = await fetch(`/api/exams/${essayExamId}/models`);
      const data = await res.json();
      const selectedModel = data?.models?.find((m: ModelOption) => m.id === modelId);
      if (!selectedModel) return;

      // Fetch questions for this model by loading models data
      const modelRes = await fetch(`/api/exams/${essayExamId}/models`);
      const modelData = await modelRes.json();
      // We need to get the essay questions for this specific model
      // The models endpoint returns all models, but we need the questions
      // Let's use the exam models API which includes questions
      const examRes = await fetch(`/api/exams/${essayExamId}`);
      const examData = await examRes.json();
      const exam = examData;
      if (exam?.models) {
        const targetModel = exam.models.find((m: any) => m.id === modelId);
        if (targetModel?.questions) {
          const essayQs = targetModel.questions
            .filter((q: any) => q.type === 'essay')
            .sort((a: any, b: any) => a.questionOrder - b.questionOrder)
            .map((q: any) => ({
              id: q.id,
              questionText: q.questionText,
              type: q.type,
              questionOrder: q.questionOrder,
              maxScore: q.maxScore || 5,
              rubric: q.rubric,
            }));
          setEssayQuestions(essayQs);
          // Initialize empty answers
          const initAnswers: Record<string, string> = {};
          essayQs.forEach((q: EssayQuestion) => { initAnswers[String(q.questionOrder)] = ''; });
          setEssayAnswers(initAnswers);
        }
      }
    } catch {
      toast.error('حدث خطأ في تحميل الأسئلة');
    }
    setEssayLoadingQuestions(false);
  };

  const handleEssayAnswerChange = (order: string, value: string) => {
    setEssayAnswers(prev => ({ ...prev, [order]: value }));
  };

  const handleEssayGrade = async () => {
    if (!essayModelId) return toast.error('اختر النموذج أولاً');
    if (!essayQuestions.length) return toast.error('لا يوجد أسئلة مقالية في هذا النموذج');

    // Check if any answer is provided
    const hasAnyAnswer = Object.values(essayAnswers).some(a => a.trim().length > 0);
    if (!hasAnyAnswer) return toast.error('يرجى كتابة إجابة واحدة على الأقل');

    setEssayGrading(true);
    setEssayResult(null);
    setEssayError(null);
    setEssayProgress({ current: 0, total: essayQuestions.length });

    // Simulate progress since the API processes all at once
    const progressInterval = setInterval(() => {
      setEssayProgress(prev => {
        if (prev.current < prev.total - 1) {
          return { ...prev, current: prev.current + 1 };
        }
        return prev;
      });
    }, 3000);

    try {
      // Check if model already has OMR results
      const existingSheetRes = await fetch(`/api/grading/essay-grade?modelId=${essayModelId}`);
      const existingData = await existingSheetRes.json();

      const res = await fetch('/api/grading/essay-grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: essayModelId,
          essayAnswers,
          studentName: essayStudentName || null,
        }),
      });

      let data: any;
      try {
        data = await res.json();
      } catch {
        setEssayError('فشل في قراءة استجابة الخادم');
        toast.error('فشل في قراءة استجابة الخادم');
        setEssayGrading(false);
        clearInterval(progressInterval);
        return;
      }

      if (!res.ok) {
        const msg = data.error || 'حدث خطأ أثناء التصحيح';
        setEssayError(msg);
        toast.error(msg);
        setEssayGrading(false);
        clearInterval(progressInterval);
        return;
      }

      setEssayProgress({ current: essayQuestions.length, total: essayQuestions.length });
      setEssayResult(data);

      toast.success(`تم تصحيح ${essayQuestions.length} سؤال مقالي — المجموع: ${data.totalEssayScore}/${data.maxEssayScore}`);

      // Refresh sheets
      try {
        const sheetsRes = await fetch('/api/grading/sheets');
        setSheets(await sheetsRes.json());
      } catch {}
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setEssayError(msg);
      toast.error(`حدث خطأ أثناء التصحيح: ${msg}`);
    }

    setEssayGrading(false);
    clearInterval(progressInterval);
  };

  const handleEssayReset = () => {
    setEssayResult(null);
    setEssayError(null);
    const initAnswers: Record<string, string> = {};
    essayQuestions.forEach(q => { initAnswers[String(q.questionOrder)] = ''; });
    setEssayAnswers(initAnswers);
  };

  // ── Helpers ──
  const statusLabel = (s: string) => {
    switch (s) {
      case 'completed': return 'مكتمل';
      case 'processing': return 'قيد المعالجة';
      case 'failed': return 'فشل';
      default: return 'معلق';
    }
  };
  const statusVariant = (s: string) => {
    switch (s) {
      case 'completed': return 'default' as const;
      case 'processing': return 'secondary' as const;
      case 'failed': return 'destructive' as const;
      default: return 'outline' as const;
    }
  };

  const getGradeColor = (p: number) => {
    if (p >= 90) return 'text-green-600 bg-green-50';
    if (p >= 75) return 'text-blue-600 bg-blue-50';
    if (p >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getGradeLabel = (p: number) => {
    if (p >= 90) return 'ممتاز';
    if (p >= 75) return 'جيد جداً';
    if (p >= 60) return 'جيد';
    return 'ضعيف';
  };

  const getDetectionLabel = (method?: string) => {
    if (method === 'qr_code') return { label: 'رمز QR', icon: QrCode, color: 'text-emerald-600' };
    if (method === 'fallback_score') return { label: 'تحليل ذكي', icon: Zap, color: 'text-amber-600' };
    return { label: 'تصحيح', icon: Sparkles, color: 'text-indigo-600' };
  };

  const getScoreColor = (score: number, max: number) => {
    const pct = max > 0 ? (score / max) * 100 : 0;
    if (pct >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (pct >= 50) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getScoreBadgeColor = (score: number, max: number) => {
    const pct = max > 0 ? (score / max) * 100 : 0;
    if (pct >= 80) return 'bg-green-100 text-green-700 border-green-200';
    if (pct >= 50) return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-red-100 text-red-700 border-red-200';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">التصحيح</h1>
        <p className="text-gray-500 mt-1">تصحيح آلي بالذكاء الاصطناعي مع التعرف التلقائي على النموذج أو تسجيل يدوي للنتائج</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 rounded-xl p-1 h-auto flex-wrap">
          <TabsTrigger value="omr" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2.5">
            <Brain className="w-4 h-4" />
            تصحيح آلي بالـ AI
          </TabsTrigger>
          <TabsTrigger value="manual" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2.5">
            <FileText className="w-4 h-4" />
            تسجيل يدوي
          </TabsTrigger>
          <TabsTrigger value="essay" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2.5">
            <PenLine className="w-4 h-4" />
            تصحيح المقال
          </TabsTrigger>
        </TabsList>

        {/* OMR Automatic Grading Tab */}
        <TabsContent value="omr" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-0 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                  التصحيح الآلي بالذكاء الاصطناعي
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-500">
                  ارفع صورة ورقة الإجابة واختر الاختبار فقط — سيتم التعرف على النموذج تلقائياً عبر رمز QR أو بالتحليل الذكي.
                </p>

                <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <QrCode className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-indigo-700">تعرف تلقائي على النموذج</p>
                    <p className="text-[11px] text-indigo-500">يرفع صورة ورقة الإجابة ويضغط تصحيح — النظام يتكفل بالباقي</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <Label className="mb-1.5 block">الاختبار</Label>
                    <Select value={omrExamId} onValueChange={handleOmrExamChange}>
                      <SelectTrigger><SelectValue placeholder="اختر الاختبار" /></SelectTrigger>
                      <SelectContent>
                        {exams.map(e => (
                          <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-1.5 block">اسم الطالب (اختياري)</Label>
                    <Input value={omrStudentName} onChange={e => setOmrStudentName(e.target.value)} placeholder="اسم الطالب" />
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="mb-1.5 block">صورة ورقة الإجابة</Label>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                  {omrPreview ? (
                    <div className="relative group rounded-xl overflow-hidden border-2 border-dashed border-indigo-300 bg-indigo-50/50">
                      <img src={omrPreview} alt="معاينة" className="w-full h-48 object-contain bg-white" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button variant="secondary" onClick={() => { fileInputRef.current?.click(); }} className="gap-2">
                          <Upload className="w-4 h-4" />
                          تغيير الصورة
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 left-2 bg-white/80 hover:bg-white rounded-full w-8 h-8"
                        onClick={() => { setOmrImage(null); setOmrPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                      >
                        ✕
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-all"
                    >
                      <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                        <Upload className="w-7 h-7 text-indigo-500" />
                      </div>
                      <p className="text-sm font-medium text-gray-700">اضغط لاختيار صورة ورقة الإجابة</p>
                      <p className="text-xs text-gray-400 mt-1">JPG, PNG — سيتم التعرف على النموذج تلقائياً</p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleOmrGrade}
                  disabled={omrLoading || !omrExamId || !omrImage}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-xl gap-2 py-5 text-base font-bold"
                >
                  {omrLoading ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> جاري التصحيح والتعرف على النموذج...</>
                  ) : (
                    <><Sparkles className="w-5 h-5" /> تصحيح تلقائي</>
                  )}
                </Button>

                {omrLoading && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>خطوات التصحيح:</span>
                    </div>
                    <div className="space-y-1.5">
                      {[
                        { step: 'تحميل الصورة', icon: Upload },
                        { step: 'البحث عن رمز QR للتعرف على النموذج', icon: QrCode },
                        { step: 'اكتشاف الدوائر بالـ YOLO', icon: Eye },
                        { step: 'تصنيف الدوائر (مظللة/فارغة)', icon: Brain },
                        { step: 'مقارنة الإجابات بالنموذج', icon: CheckCircle },
                        { step: 'حساب الدرجة', icon: BarChart3 },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <Loader2 className="w-3 h-3 animate-spin text-indigo-500" />
                          <item.icon className="w-3 h-3 text-gray-400" />
                          <span className="text-gray-600">{item.step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {omrError && (
                  <div className="border-2 border-red-200 bg-red-50 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-red-700">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="font-bold text-sm">حدث خطأ أثناء التصحيح</span>
                    </div>
                    <p className="text-xs text-red-600 leading-relaxed break-words bg-white/60 rounded-lg p-3 font-mono" dir="ltr" style={{ textAlign: 'left' }}>
                      {omrError}
                    </p>
                    <Button variant="outline" size="sm" onClick={() => setOmrError(null)} className="text-red-600 border-red-200 hover:bg-red-100 rounded-lg">
                      إغلاق
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                  أوراق الإجابة
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sheets.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <ScanLine className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>لا توجد أوراق إجابة بعد</p>
                    <p className="text-xs mt-1">ارفع صورة ورقة إجابة للبدء</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sheets.slice(0, 10).map(sheet => (
                      <div key={sheet.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                        <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileCheck className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{sheet.studentName || 'بدون اسم'}</p>
                          <p className="text-xs text-gray-400">
                            {new Date(sheet.createdAt).toLocaleDateString('ar-SA')} - {new Date(sheet.createdAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="text-left flex-shrink-0">
                          {sheet.results?.[0] && (
                            <>
                              <div className={`text-lg font-bold ${getGradeColor(sheet.results[0].percentage).split(' ')[0]}`}>
                                {sheet.results[0].percentage.toFixed(0)}%
                              </div>
                              <div className="text-[10px] text-gray-400">{sheet.results[0].totalScore}/{sheet.results[0].maxScore}</div>
                            </>
                          )}
                        </div>
                        <Badge variant={statusVariant(sheet.status)} className="text-[10px] flex-shrink-0">
                          {statusLabel(sheet.status)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Manual Grading Tab */}
        <TabsContent value="manual" className="mt-4">
          <Card className="border-0 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ScanLine className="w-5 h-5 text-indigo-600" />
                تسجيل نتيجة يدوية
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>الاختبار</Label>
                  <Select value={form.examId} onValueChange={handleManualExamChange}>
                    <SelectTrigger><SelectValue placeholder="اختر الاختبار" /></SelectTrigger>
                    <SelectContent>
                      {exams.map(e => (
                        <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>النموذج</Label>
                  <Select value={form.modelId} onValueChange={v => setForm({ ...form, modelId: v })}>
                    <SelectTrigger><SelectValue placeholder="اختر النموذج" /></SelectTrigger>
                    <SelectContent>
                      {models.map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>اسم الطالب</Label>
                  <Input value={form.studentName} onChange={e => setForm({ ...form, studentName: e.target.value })} placeholder="اسم الطالب" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>الدرجة</Label>
                    <Input type="number" min="0" value={form.totalScore} onChange={e => setForm({ ...form, totalScore: e.target.value })} placeholder="0" />
                  </div>
                  <div>
                    <Label>من (الأقصى)</Label>
                    <Input type="number" min="1" value={form.maxScore} onChange={e => setForm({ ...form, maxScore: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>صحيحة</Label>
                    <Input type="number" min="0" value={form.correctAnswers} onChange={e => setForm({ ...form, correctAnswers: e.target.value })} />
                  </div>
                  <div>
                    <Label>خاطئة</Label>
                    <Input type="number" min="0" value={form.wrongAnswers} onChange={e => setForm({ ...form, wrongAnswers: e.target.value })} />
                  </div>
                  <div>
                    <Label>بدون إجابة</Label>
                    <Input type="number" min="0" value={form.unanswered} onChange={e => setForm({ ...form, unanswered: e.target.value })} />
                  </div>
                </div>
              </div>
              <Button onClick={handleSubmit} disabled={loading} className="mt-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 w-full sm:w-auto">
                {loading ? (
                  <><AlertCircle className="w-4 h-4 animate-spin" /> جاري التسجيل...</>
                ) : (
                  <><FileCheck className="w-4 h-4" /> تسجيل النتيجة</>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══════════════════ Essay Grading Tab ═══════════════════ */}
        <TabsContent value="essay" className="mt-4">
          <div className="space-y-6">
            {/* Step 1: Select Exam & Model */}
            <Card className="border-0 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-indigo-600 rounded-lg flex items-center justify-center">
                    <PenLine className="w-5 h-5 text-white" />
                  </div>
                  تصحيح الأسئلة المقالية بالذكاء الاصطناعي
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-emerald-50 to-indigo-50 rounded-xl border border-emerald-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Brain className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-700">تصحيح ذكي للمقالات</p>
                    <p className="text-[11px] text-emerald-500">يقوم الذكاء الاصطناعي بتقييم الإجابات المقالية بناءً على معايير التقييم المحددة</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="mb-1.5 block">
                      <span className="text-xs text-gray-400 block mb-0.5">الخطوة 1</span>
                      اختر الاختبار
                    </Label>
                    <Select value={essayExamId} onValueChange={handleEssayExamChange}>
                      <SelectTrigger>
                        <SelectValue placeholder={essayExams.length > 0 ? 'اختر اختبار يحتوي أسئلة مقالية' : 'لا يوجد اختبارات مقالية'} />
                      </SelectTrigger>
                      <SelectContent>
                        {essayExams.map(e => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.title}
                            <span className="text-xs text-gray-400 mr-2">({e.essayCount} مقالي)</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="mb-1.5 block">
                      <span className="text-xs text-gray-400 block mb-0.5">الخطوة 2</span>
                      اختر النموذج
                    </Label>
                    <Select value={essayModelId} onValueChange={handleEssayModelChange} disabled={!essayExamId || essayLoadingModels}>
                      <SelectTrigger>
                        <SelectValue placeholder={essayLoadingModels ? 'جاري التحميل...' : essayModels.length > 0 ? 'اختر النموذج' : 'اختر الاختبار أولاً'} />
                      </SelectTrigger>
                      <SelectContent>
                        {essayModels.map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="mb-1.5 block">
                      <span className="text-xs text-gray-400 block mb-0.5">اختياري</span>
                      اسم الطالب
                    </Label>
                    <Input
                      value={essayStudentName}
                      onChange={e => setEssayStudentName(e.target.value)}
                      placeholder="اسم الطالب"
                    />
                  </div>
                </div>

                {essayLoadingQuestions && (
                  <div className="flex items-center justify-center gap-2 py-6 text-gray-500">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">جاري تحميل الأسئلة المقالية...</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 2: Essay Questions & Answers */}
            {essayQuestions.length > 0 && !essayResult && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-emerald-600" />
                    الأسئلة المقالية ({essayQuestions.length} سؤال)
                  </h3>
                  <div className="text-sm text-gray-400">
                    الدرجة العظمى الكلية: {essayQuestions.reduce((sum, q) => sum + q.maxScore, 0)} نقطة
                  </div>
                </div>

                {essayQuestions.map((q) => (
                  <Card key={q.id} className="border-0 bg-white shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                            {q.questionOrder}
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-base text-gray-900 leading-relaxed">
                              {q.questionText}
                            </CardTitle>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-600 border-emerald-200">
                                {q.maxScore} نقطة
                              </Badge>
                              {q.rubric && (
                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">
                                  معايير تقييم
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      {q.rubric && (
                        <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                          <p className="text-xs text-blue-600 font-bold mb-1">معايير التقييم:</p>
                          <p className="text-xs text-blue-700 leading-relaxed">
                            {typeof q.rubric === 'string' ? q.rubric : JSON.stringify(q.rubric)}
                          </p>
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-gray-500">إجابة الطالب:</Label>
                        <Textarea
                          value={essayAnswers[String(q.questionOrder)] || ''}
                          onChange={(e) => handleEssayAnswerChange(String(q.questionOrder), e.target.value)}
                          placeholder={`اكتب إجابة السؤال ${q.questionOrder} هنا...`}
                          className="min-h-[120px] resize-y text-sm leading-relaxed"
                          disabled={essayGrading}
                        />
                        <div className="flex justify-end">
                          <span className={`text-xs ${(essayAnswers[String(q.questionOrder)] || '').length > 0 ? 'text-gray-400' : 'text-gray-300'}`}>
                            {(essayAnswers[String(q.questionOrder)] || '').length} حرف
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Grade Button */}
                <div className="sticky bottom-4 z-10">
                  <Button
                    onClick={handleEssayGrade}
                    disabled={essayGrading}
                    className="w-full bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 rounded-xl gap-2 py-5 text-base font-bold shadow-lg"
                  >
                    {essayGrading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        جاري تصحيح السؤال {essayProgress.current + 1} من {essayProgress.total}...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        تصحيح بالذكاء الاصطناعي
                      </>
                    )}
                  </Button>

                  {essayGrading && (
                    <div className="mt-3 bg-white rounded-xl p-3 shadow-md border">
                      <Progress value={essayProgress.total > 0 ? (essayProgress.current / essayProgress.total) * 100 : 0} className="h-2" />
                      <p className="text-xs text-center text-gray-500 mt-1.5">
                        يتم تصحيح {essayQuestions.length} سؤال مقالي بالذكاء الاصطناعي...
                      </p>
                    </div>
                  )}
                </div>

                {essayError && (
                  <div className="border-2 border-red-200 bg-red-50 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-red-700">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="font-bold text-sm">حدث خطأ أثناء التصحيح</span>
                    </div>
                    <p className="text-xs text-red-600 leading-relaxed">{essayError}</p>
                    <Button variant="outline" size="sm" onClick={() => setEssayError(null)} className="text-red-600 border-red-200 hover:bg-red-100 rounded-lg">
                      إغلاق
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* No essay questions message */}
            {essayModelId && !essayLoadingQuestions && essayQuestions.length === 0 && !essayResult && (
              <Card className="border-0 bg-white">
                <CardContent className="py-12 text-center">
                  <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">لا يوجد أسئلة مقالية في هذا النموذج</p>
                  <p className="text-xs text-gray-400 mt-1">اختر نموذجاً آخر أو أضف أسئلة مقالية للاختبار</p>
                </CardContent>
              </Card>
            )}

            {/* No essay exams message */}
            {essayExams.length === 0 && (
              <Card className="border-0 bg-white">
                <CardContent className="py-12 text-center">
                  <PenLine className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">لا يوجد اختبارات تحتوي أسئلة مقالية</p>
                  <p className="text-xs text-gray-400 mt-1">أضف أسئلة مقالية عند إنشاء اختبار جديد</p>
                </CardContent>
              </Card>
            )}

            {/* ── Essay Grading Results ── */}
            {essayResult && (
              <div className="space-y-4">
                {/* Reset button */}
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-emerald-600" />
                    نتائج التصحيح
                  </h3>
                  <Button variant="outline" size="sm" onClick={handleEssayReset} className="gap-1.5 text-gray-600">
                    <RotateCcw className="w-3.5 h-3.5" />
                    تصحيح جديد
                  </Button>
                </div>

                {/* Total Summary Card */}
                <Card className="border-0 bg-white shadow-sm">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Total Essay Score */}
                      <div className={`text-center p-4 rounded-xl ${getGradeColor(essayResult.maxEssayScore > 0 ? (essayResult.totalEssayScore / essayResult.maxEssayScore) * 100 : 0)}`}>
                        <div className="text-3xl font-black">
                          {essayResult.totalEssayScore}
                          <span className="text-lg text-gray-400">/{essayResult.maxEssayScore}</span>
                        </div>
                        <div className="text-xs font-bold mt-1">مجموع المقالات</div>
                      </div>

                      {/* Grade */}
                      <div className="text-center p-4 rounded-xl bg-gray-50">
                        <div className="text-2xl font-bold text-gray-900">{essayResult.result.gradeLabel}</div>
                        <div className="text-xs text-gray-500 mt-1">التقدير</div>
                      </div>

                      {/* Overall Score */}
                      <div className="text-center p-4 rounded-xl bg-gray-50">
                        <div className="text-2xl font-bold text-gray-900">
                          {essayResult.result.percentage.toFixed(1)}%
                        </div>
                        <div className="text-xs text-gray-500 mt-1">النسبة الكلية</div>
                      </div>

                      {/* Combined Info */}
                      <div className="text-center p-4 rounded-xl bg-gray-50">
                        <div className="text-lg font-bold text-gray-900">
                          {essayResult.result.totalScore}
                          <span className="text-sm text-gray-400">/{essayResult.result.maxScore}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">المجموع الكلي</div>
                      </div>
                    </div>

                    {/* Score Bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                        <span>الأداء في المقالات</span>
                        <span>{essayResult.maxEssayScore > 0 ? Math.round((essayResult.totalEssayScore / essayResult.maxEssayScore) * 100) : 0}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            essayResult.maxEssayScore > 0 && (essayResult.totalEssayScore / essayResult.maxEssayScore) >= 0.8
                              ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                              : essayResult.maxEssayScore > 0 && (essayResult.totalEssayScore / essayResult.maxEssayScore) >= 0.5
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                                : 'bg-gradient-to-r from-red-400 to-rose-500'
                          }`}
                          style={{ width: `${essayResult.maxEssayScore > 0 ? Math.min((essayResult.totalEssayScore / essayResult.maxEssayScore) * 100, 100) : 0}%` }}
                        />
                      </div>
                    </div>

                    {/* If there were existing objective results, show breakdown */}
                    {essayResult.result.objectiveMax > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2 p-3 bg-indigo-50 rounded-xl">
                          <Target className="w-5 h-5 text-indigo-600" />
                          <div>
                            <div className="text-sm font-bold text-indigo-700">
                              {essayResult.result.objectiveScore}/{essayResult.result.objectiveMax}
                            </div>
                            <div className="text-[10px] text-indigo-500">الأسئلة الموضوعية</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl">
                          <PenLine className="w-5 h-5 text-emerald-600" />
                          <div>
                            <div className="text-sm font-bold text-emerald-700">
                              {essayResult.totalEssayScore}/{essayResult.maxEssayScore}
                            </div>
                            <div className="text-[10px] text-emerald-500">الأسئلة المقالية</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Individual Question Results */}
                <ScrollArea className="max-h-[600px]">
                  <div className="space-y-4 pb-4">
                    {essayResult.details.map((detail, idx) => (
                      <Card key={idx} className="border-0 bg-white shadow-sm">
                        <CardContent className="p-5">
                          {/* Header */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-start gap-3 flex-1">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-sm ${
                                detail.score >= detail.maxScore * 0.8
                                  ? 'bg-green-100 text-green-700'
                                  : detail.score >= detail.maxScore * 0.5
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-red-100 text-red-700'
                              }`}>
                                {detail.questionOrder}
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 leading-relaxed">
                                  {detail.questionText}
                                </p>
                              </div>
                            </div>
                            <Badge className={`text-sm font-bold px-3 py-1 border ${getScoreBadgeColor(detail.score, detail.maxScore)}`}>
                              {detail.score}/{detail.maxScore}
                            </Badge>
                          </div>

                          {/* Score bar */}
                          <div className="mb-3">
                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  detail.score >= detail.maxScore * 0.8
                                    ? 'bg-green-500'
                                    : detail.score >= detail.maxScore * 0.5
                                      ? 'bg-amber-500'
                                      : 'bg-red-500'
                                }`}
                                style={{ width: `${detail.maxScore > 0 ? Math.min((detail.score / detail.maxScore) * 100, 100) : 0}%` }}
                              />
                            </div>
                          </div>

                          {/* Student answer (collapsed) */}
                          {detail.studentAnswer && (
                            <details className="mb-3">
                              <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700 transition-colors">
                                إجابة الطالب
                              </summary>
                              <div className="mt-1.5 p-3 bg-gray-50 rounded-lg text-xs text-gray-700 leading-relaxed max-h-40 overflow-y-auto">
                                {detail.studentAnswer}
                              </div>
                            </details>
                          )}

                          {/* Feedback sections */}
                          <div className="space-y-2">
                            {/* Feedback */}
                            {detail.feedback && (
                              <div className="flex items-start gap-2 p-2.5 bg-blue-50 rounded-lg">
                                <MessageSquare className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-xs font-bold text-blue-600">ملاحظات:</p>
                                  <p className="text-xs text-blue-700 leading-relaxed">{detail.feedback}</p>
                                </div>
                              </div>
                            )}

                            {/* Strengths */}
                            {detail.strengths && (
                              <div className="flex items-start gap-2 p-2.5 bg-green-50 rounded-lg">
                                <ThumbsUp className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-xs font-bold text-green-600">نقاط القوة:</p>
                                  <p className="text-xs text-green-700 leading-relaxed">{detail.strengths}</p>
                                </div>
                              </div>
                            )}

                            {/* Improvements */}
                            {detail.improvements && (
                              <div className="flex items-start gap-2 p-2.5 bg-amber-50 rounded-lg">
                                <ArrowUpCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-xs font-bold text-amber-600">نقاط التحسين:</p>
                                  <p className="text-xs text-amber-700 leading-relaxed">{detail.improvements}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>

                {/* Save confirmation */}
                <Card className="border-0 bg-emerald-50">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                      <span className="text-sm font-medium text-emerald-700">
                        تم حفظ النتائج وربطها بالنموذج تلقائياً
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-white text-emerald-600 border-emerald-200 text-xs">
                        <Save className="w-3 h-3 ml-1" />
                        محفوظ
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* OMR Result Detail Dialog */}
      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              نتيجة التصحيح الآلي
            </DialogTitle>
            <DialogDescription>
              تم تصحيح ورقة الإجابة باستخدام الذكاء الاصطناعي
            </DialogDescription>
          </DialogHeader>

          {omrResult && (
            <div className="space-y-4 mt-2">
              {omrResult.detection_method && (
                <div className={`flex items-center gap-3 p-3 rounded-xl ${omrResult.detection_method === 'qr_code' ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'}`}>
                  {(() => {
                    const det = getDetectionLabel(omrResult.detection_method);
                    const DetIcon = det.icon;
                    return (
                      <>
                        <DetIcon className={`w-5 h-5 ${det.color}`} />
                        <div>
                          <p className={`text-sm font-bold ${det.color}`}>
                            تم التعرف على النموذج عبر: {det.label}
                          </p>
                          <p className="text-xs text-gray-500">
                            {omrResult.detected_model?.name || omrResult.model_name || 'غير محدد'}
                            {omrResult.detected_model?.modelCode && (
                              <span className="mr-2 text-gray-400">({omrResult.detected_model.modelCode})</span>
                            )}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className={`text-center p-4 rounded-xl ${getGradeColor(omrResult.percentage)}`}>
                  <div className="text-3xl font-black">{omrResult.percentage.toFixed(1)}%</div>
                  <div className="text-xs font-bold mt-1">{getGradeLabel(omrResult.percentage)}</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-gray-50">
                  <div className="text-2xl font-bold text-gray-900">{omrResult.totalScore}<span className="text-gray-400 text-sm">/{omrResult.maxScore}</span></div>
                  <div className="text-xs text-gray-500 mt-1">الدرجة</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-gray-50">
                  <div className="text-2xl font-bold text-gray-900">{omrResult.studentName || '—'}</div>
                  <div className="text-xs text-gray-500 mt-1">الطالب</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <div className="text-lg font-bold text-green-700">{omrResult.correctAnswers}</div>
                    <div className="text-[10px] text-green-500">صحيحة</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-red-50 rounded-xl">
                  <XCircle className="w-5 h-5 text-red-600" />
                  <div>
                    <div className="text-lg font-bold text-red-700">{omrResult.wrongAnswers}</div>
                    <div className="text-[10px] text-red-500">خاطئة</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
                  <MinusCircle className="w-5 h-5 text-gray-400" />
                  <div>
                    <div className="text-lg font-bold text-gray-600">{omrResult.unanswered}</div>
                    <div className="text-[10px] text-gray-400">بدون إجابة</div>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-bold text-gray-900 mb-3">تفاصيل الإجابات</h4>
                <div className="max-h-[300px] overflow-y-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 text-center">#</TableHead>
                        <TableHead className="text-center">النوع</TableHead>
                        <TableHead className="text-center">إجابة الطالب</TableHead>
                        <TableHead className="text-center">الإجابة الصحيحة</TableHead>
                        <TableHead className="text-center">النتيجة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {omrResult.details.map((d, i) => (
                        <TableRow key={i} className={d.is_correct ? '' : 'bg-red-50/50'}>
                          <TableCell className="text-center font-mono text-sm">{d.question}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant={d.type === 'tf' ? 'secondary' : 'outline'} className="text-[10px]">
                              {d.type === 'tf' ? 'صح/خطأ' : 'اختيار'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-medium">
                            {d.student_answer === null ? (
                              <span className="text-gray-400">—</span>
                            ) : d.type === 'tf' ? (
                              <span>{d.student_answer === 'true' ? 'صح' : 'خطأ'}</span>
                            ) : (
                              <span>{String.fromCharCode(65 + (typeof d.student_answer === 'number' ? d.student_answer - 1 : 0))}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {d.correct_answer === null ? (
                              <span className="text-gray-400">—</span>
                            ) : d.type === 'tf' ? (
                              <span>{d.correct_answer === 'true' ? 'صح' : 'خطأ'}</span>
                            ) : (
                              <span>{String.fromCharCode(65 + (typeof d.correct_answer === 'number' ? d.correct_answer - 1 : 0))}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {d.student_answer === null ? (
                              <MinusCircle className="w-4 h-4 text-gray-400 mx-auto" />
                            ) : d.is_correct ? (
                              <CheckCircle className="w-4 h-4 text-green-600 mx-auto" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600 mx-auto" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <Button onClick={() => setShowResultDialog(false)} className="w-full rounded-xl">
                إغلاق
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
