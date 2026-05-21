'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, CheckCircle, XCircle, MinusCircle, BarChart3 } from 'lucide-react';

interface Result {
  id: string;
  studentName?: string;
  totalScore: number;
  maxScore: number;
  percentage?: number;
  correctAnswers?: number;
  wrongAnswers?: number;
  unanswered?: number;
  answers?: string;
  createdAt: string;
}

export default function ResultDetailPage() {
  const params = useParams();
  const resultId = params.id as string;
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchResult = useCallback(async () => {
    const res = await fetch(`/api/grading/${resultId}`);
    if (res.ok) {
      const data = await res.json();
      setResult(data);
    }
    setLoading(false);
  }, [resultId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/grading/${resultId}`);
      if (res.ok && !cancelled) {
        const data = await res.json();
        setResult(data);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [resultId]);

  const getGrade = (p: number) => {
    if (p >= 90) return { label: 'ممتاز', color: 'bg-green-100 text-green-700 border-green-200' };
    if (p >= 75) return { label: 'جيد جداً', color: 'bg-blue-100 text-blue-700 border-blue-200' };
    if (p >= 60) return { label: 'جيد', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' };
    return { label: 'ضعيف', color: 'bg-red-100 text-red-700 border-red-200' };
  };

  const getPercentageColor = (p: number) => {
    if (p >= 90) return 'text-green-600';
    if (p >= 75) return 'text-blue-600';
    if (p >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <div className="h-48 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  if (!result) {
    return <div className="text-center py-16 text-gray-400">النتيجة غير موجودة</div>;
  }

  const grade = getGrade(result.percentage || 0);
  const percentage = result.percentage || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="rounded-xl">
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>

      {/* Score Summary */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-0 bg-gradient-to-l from-indigo-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold mb-1">{result.studentName || 'بدون اسم'}</h1>
                <p className="text-blue-100 text-sm">{new Date(result.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold">{percentage.toFixed(1)}%</div>
                <div className="text-blue-100 text-sm mt-1">{result.totalScore} / {result.maxScore}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 bg-white">
            <CardContent className="p-4 text-center">
              <span className={`inline-block text-xs px-3 py-1 rounded-full font-bold ${grade.color} mb-2`}>{grade.label}</span>
              <div className="text-sm text-gray-400">التقدير</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="border-0 bg-green-50">
            <CardContent className="p-4 text-center">
              <CheckCircle className="w-5 h-5 mx-auto text-green-600 mb-1" />
              <div className="text-2xl font-bold text-green-700">{result.correctAnswers || 0}</div>
              <div className="text-xs text-green-500">صحيحة</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 bg-red-50">
            <CardContent className="p-4 text-center">
              <XCircle className="w-5 h-5 mx-auto text-red-600 mb-1" />
              <div className="text-2xl font-bold text-red-700">{result.wrongAnswers || 0}</div>
              <div className="text-xs text-red-500">خاطئة</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="border-0 bg-gray-50">
            <CardContent className="p-4 text-center">
              <MinusCircle className="w-5 h-5 mx-auto text-gray-400 mb-1" />
              <div className="text-2xl font-bold text-gray-600">{result.unanswered || 0}</div>
              <div className="text-xs text-gray-500">بدون إجابة</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Performance Bar */}
      <Card className="border-0 bg-white">
        <CardContent className="p-5">
          <div className="flex items-center gap-4 mb-2">
            <BarChart3 className="w-5 h-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">مستوى الأداء</span>
          </div>
          <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full rounded-full ${percentage >= 90 ? 'bg-green-500' : percentage >= 75 ? 'bg-blue-500' : percentage >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
