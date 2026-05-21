'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowRight, Printer, Loader2 } from 'lucide-react';
import {
  type ExamQuestion,
  type ExamModel,
  type Exam,
  buildOMRShadingPages,
  renderOMRShadingPage,
} from '../../print-utils';

export default function ShadingModelPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 style={{ width: 32, height: 32, color: '#fff', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#fff', fontSize: 18, marginRight: 12 }}>جاري التحميل...</p>
      </div>
    }>
      <ShadingModelContent />
    </Suspense>
  );
}

function ShadingModelContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const examId = params.id as string;
  const modelId = params.modelId as string;

  const [model, setModel] = useState<ExamModel | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [modelsRes, examRes] = await Promise.all([
        fetch(`/api/exams/${examId}/models`),
        fetch(`/api/exams/${examId}`),
      ]);
      if (examRes.ok) setExam(await examRes.json());
      if (modelsRes.ok) {
        const models: ExamModel[] = await modelsRes.json();
        const found = models.find(m => m.id === modelId);
        setModel(found || null);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
    setLoading(false);
  }, [examId, modelId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (model && searchParams.get('autoPrint') === 'true') {
      setTimeout(() => window.print(), 800);
    }
  }, [model, searchParams]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <Loader2 style={{ width: 32, height: 32, color: '#fff', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#fff', fontSize: 18 }}>جاري تحميل ورقة التظليل...</p>
      </div>
    );
  }

  if (!model || !exam) {
    return (
      <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <p style={{ color: '#fff', fontSize: 18 }}>النموذج غير موجود</p>
        <Button variant="secondary" onClick={() => window.history.back()} style={{ background: '#fff', color: '#374151' }}>
          <ArrowRight style={{ width: 16, height: 16, marginLeft: 8 }} /> رجوع
        </Button>
      </div>
    );
  }

  const subject = exam?.bank?.subject || exam?.title || 'مادة الاختبار';

  // Dynamic question counts from actual data
  const sortedQuestions = [...model.questions].sort((a, b) => {
    const typeOrder: Record<string, number> = { true_false: 1, multiple_choice: 2, essay: 3 };
    return (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99);
  });

  const totalTf = sortedQuestions.filter(q => q.type === 'true_false').length;
  const totalMc = sortedQuestions.filter(q => q.type === 'multiple_choice').length;

  const omrPages = buildOMRShadingPages(totalTf, totalMc);

  return (
    <div style={{ minHeight: '100vh', width: '100%', backgroundColor: '#e0e0e0', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'auto', padding: '16px' }} dir="rtl">
      {/* Control Buttons */}
      <div className="no-print" style={{ position: 'fixed', top: 20, left: 20, zIndex: 200, display: 'flex', gap: 8 }}>
        <Button onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <Printer size={18} /> طباعة ورقة التظليل
        </Button>
        <Button variant="secondary" onClick={() => window.history.back()} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', color: '#374151', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <ArrowRight size={18} /> رجوع
        </Button>
      </div>

      {omrPages.map((pageInfo, pageIdx) => {
        const isLast = pageIdx === omrPages.length - 1;

        return (
          <div key={pageIdx} style={{
            width: '210mm',
            height: '297mm',
            backgroundColor: '#fff',
            position: 'relative',
            padding: '12mm 15mm',
            overflow: 'hidden',
            boxShadow: '0 0 10px rgba(0,0,0,0.3)',
            pageBreakAfter: isLast ? 'auto' : 'always',
            breakAfter: isLast ? 'auto' : 'page',
            userSelect: 'none',
            boxSizing: 'border-box',
          }}>
            {renderOMRShadingPage(
              pageInfo,
              model,
              examId,
              subject,
              omrPages.length,
              pageIdx,
            )}
          </div>
        );
      })}

      {omrPages.length === 0 && (
        <div style={{
          width: '210mm',
          height: '297mm',
          backgroundColor: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '18px',
          color: '#999',
        }}>
          لا توجد أسئلة في هذا النموذج
        </div>
      )}

      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          html, body {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            overflow: visible !important;
            -webkit-text-size-adjust: 100% !important;
          }
          @page { size: A4 portrait; margin: 0; }
          div { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>
    </div>
  );
}
