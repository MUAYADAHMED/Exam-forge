'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Layers, QrCode, Users, FileQuestion, Printer, Eye, Copy, Grid3X3 } from 'lucide-react';

interface ExamQuestion {
  id: string;
  questionText: string;
  type: string;
  choices?: string;
  correctAnswer: string;
  questionOrder: number;
}

interface ExamModel {
  id: string;
  name: string;
  modelNumber?: number;
  modelCode?: string;
  studentName?: string;
  seatNumber?: string;
  questions: ExamQuestion[];
}

interface Exam {
  id: string;
  title: string;
  status: string;
  tfCount: number;
  mcCount: number;
  bank?: { name: string };
  models: ExamModel[];
}

export default function ExamModelsPage() {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);

  const fetchExam = useCallback(async () => {
    const res = await fetch(`/api/exams/${examId}`);
    if (res.ok) {
      const data = await res.json();
      setExam(data);
      if (data.models?.length > 0) {
        setSelectedModel(data.models[0].id);
      }
    }
    setLoading(false);
  }, [examId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/exams/${examId}`);
      if (res.ok && !cancelled) {
        const data = await res.json();
        setExam(data);
        if (data.models?.length > 0) {
          setSelectedModel(data.models[0].id);
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [examId]);

  const parseChoices = (choices: string | null | undefined): string[] => {
    if (!choices) return [];
    try {
      const p = JSON.parse(choices);
      return Array.isArray(p) ? p : [];
    } catch { return []; }
  };

  const handlePrintModel = (modelId: string) => {
    router.push(`/dashboard/exams/${examId}/models/${modelId}/print`);
  };

  const handlePreviewPrint = (modelId: string) => {
    router.push(`/dashboard/exams/${examId}/models/${modelId}/print?autoPrint=true`);
  };

  const handleShadingSheet = (modelId: string) => {
    router.push(`/dashboard/exams/${examId}/models/${modelId}/shading`);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <div className="h-60 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  if (!exam) {
    return <div className="text-center py-16 text-gray-400">الاختبار غير موجود</div>;
  }

  const activeModel = exam.models.find(m => m.id === selectedModel);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="rounded-xl">
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>

      <Card className="border-0 bg-gradient-to-l from-blue-500 to-indigo-600 text-white">
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold mb-1">{exam.title}</h1>
          <p className="text-blue-100 text-sm">{exam.bank?.name}</p>
          <div className="flex gap-4 mt-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{exam.models.length}</div>
              <div className="text-xs text-blue-100">نموذج</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{exam.tfCount}</div>
              <div className="text-xs text-blue-100">صح/خطأ</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-2xl font-bold">{exam.mcCount}</div>
              <div className="text-xs text-blue-100">اختيار متعدد</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Model Tabs with Print Buttons */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-lg font-bold text-gray-900">النماذج</h3>
          <Button
            onClick={() => router.push(`/dashboard/exams/${examId}/models/print-all?autoPrint=true`)}
            className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 rounded-xl gap-2 shadow-lg"
          >
            <Copy className="w-4 h-4" />
            طباعة جميع النماذج ({exam.models.length})
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {exam.models.map(model => (
            <div key={model.id} className="flex items-center gap-1 flex-shrink-0">
              <Button
                variant={selectedModel === model.id ? 'default' : 'outline'}
                onClick={() => setSelectedModel(model.id)}
                className="rounded-xl whitespace-nowrap gap-2"
              >
                <Layers className="w-4 h-4" />
                {model.name}
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 flex-shrink-0"
                onClick={() => handlePrintModel(model.id)}
                title="معاينة الطباعة"
              >
                <Eye className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 flex-shrink-0"
                onClick={() => handlePreviewPrint(model.id)}
                title="طباعة مباشرة"
              >
                <Printer className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 flex-shrink-0"
                onClick={() => handleShadingSheet(model.id)}
                title="ورقة التظليل"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Model Details */}
      {activeModel && (
        <motion.div key={activeModel.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 bg-white mb-6">
            <CardContent className="p-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <QrCode className="w-5 h-5 mx-auto text-indigo-500 mb-1" />
                  <div className="text-xs text-gray-400">رمز النموذج</div>
                  <div className="font-bold text-sm">{activeModel.modelCode || '-'}</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <Users className="w-5 h-5 mx-auto text-blue-500 mb-1" />
                  <div className="text-xs text-gray-400">اسم الطالب</div>
                  <div className="font-bold text-sm">{activeModel.studentName || '-'}</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <Layers className="w-5 h-5 mx-auto text-emerald-500 mb-1" />
                  <div className="text-xs text-gray-400">رقم المقعد</div>
                  <div className="font-bold text-sm">{activeModel.seatNumber || '-'}</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <FileQuestion className="w-5 h-5 mx-auto text-amber-500 mb-1" />
                  <div className="text-xs text-gray-400">عدد الأسئلة</div>
                  <div className="font-bold text-sm">{activeModel.questions.length}</div>
                </div>
              </div>

              {/* Print Actions */}
              <div className="flex gap-2 mt-4 pt-4 border-t">
                <Button
                  onClick={() => handlePrintModel(activeModel.id)}
                  className="flex-1 rounded-xl gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  <Eye className="w-4 h-4" />
                  معاينة ورقة الاختبار
                </Button>
                <Button
                  onClick={() => handleShadingSheet(activeModel.id)}
                  variant="outline"
                  className="flex-1 rounded-xl gap-2"
                >
                  <Grid3X3 className="w-4 h-4" />
                  ورقة التظليل
                </Button>
                <Button
                  onClick={() => handlePreviewPrint(activeModel.id)}
                  variant="outline"
                  className="flex-1 rounded-xl gap-2"
                >
                  <Printer className="w-4 h-4" />
                  طباعة مباشرة
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Questions */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-gray-900">أسئلة النموذج</h3>
            {activeModel.questions.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileQuestion className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا توجد أسئلة لهذا النموذج</p>
              </div>
            ) : (
              activeModel.questions.map((q, i) => {
                const choices = parseChoices(q.choices);
                return (
                  <Card key={q.id} className="border-0 bg-white">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-500">
                          {q.questionOrder || i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={q.type === 'true_false' ? 'secondary' : 'default'} className="text-xs">
                              {q.type === 'true_false' ? 'صح/خطأ' : 'اختيار متعدد'}
                            </Badge>
                          </div>
                          <p className="text-gray-900 font-medium mb-2">{q.questionText}</p>
                          {choices.length > 0 && (
                            <div className="grid grid-cols-2 gap-1 mb-2">
                              {choices.map((c, ci) => (
                                <div key={ci} className={`text-xs px-2 py-1 rounded-md ${parseInt(q.correctAnswer) === ci ? 'bg-green-50 text-green-700 font-medium' : 'bg-gray-50 text-gray-500'}`}>
                                  {String.fromCharCode(65 + ci)}. {c}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="text-xs text-green-600">
                            الإجابة: {q.type === 'true_false' ? (q.correctAnswer === 'true' ? 'صح' : 'خطأ') : `الخيار ${String.fromCharCode(65 + parseInt(q.correctAnswer || '0'))}`}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
