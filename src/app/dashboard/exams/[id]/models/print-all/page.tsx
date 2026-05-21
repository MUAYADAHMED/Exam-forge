'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowRight, Printer, Loader2 } from 'lucide-react';
import {
  type ExamQuestion,
  type ExamModel,
  type Exam,
  buildQuestionPages,
  renderQuestionContent,
  OMRMarkers,
  GovernmentHeader,
  StudentInfoTable,
  InstructionsTable,
  A4Page,
  buildOMRShadingPages,
  renderOMRShadingPage,
} from '../print-utils';

export default function PrintAllModelsPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: '#fff', fontSize: 18 }}>جاري التحميل...</p>
        </div>
      }
    >
      <PrintAllModelsContent />
    </Suspense>
  );
}

function PrintAllModelsContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const examId = params.id as string;

  const [models, setModels] = useState<ExamModel[]>([]);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [modelsRes, examRes] = await Promise.all([
        fetch(`/api/exams/${examId}/models`),
        fetch(`/api/exams/${examId}`),
      ]);
      if (examRes.ok) setExam(await examRes.json());
      if (modelsRes.ok) setModels(await modelsRes.json());
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
    setLoading(false);
  }, [examId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (models.length > 0 && searchParams.get('autoPrint') === 'true') {
      setTimeout(() => window.print(), 800);
    }
  }, [models, searchParams]);

  /* ── Loading ── */
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <Loader2 style={{ width: 32, height: 32, color: '#fff', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#fff', fontSize: 18 }}>جاري تحميل جميع النماذج...</p>
      </div>
    );
  }

  /* ── No models ── */
  if (models.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <p style={{ color: '#fff', fontSize: 18 }}>لا توجد نماذج للطباعة</p>
        <Button variant="secondary" onClick={() => window.history.back()} style={{ background: '#fff', color: '#374151' }}>
          <ArrowRight style={{ width: 16, height: 16, marginLeft: 8 }} /> رجوع
        </Button>
      </div>
    );
  }

  const subject = exam?.bank?.subject || exam?.title || 'مادة الاختبار';

  /* ── Render all model pages sequentially ── */
  const renderAllPages = () => {
    const elements: React.ReactNode[] = [];

    for (let mIdx = 0; mIdx < models.length; mIdx++) {
      const model = models[mIdx];

      const sortedQuestions = [...model.questions].sort((a: ExamQuestion, b: ExamQuestion) => {
        const order: Record<string, number> = { true_false: 1, multiple_choice: 2, essay: 3 };
        return (order[a.type] || 99) - (order[b.type] || 99);
      });

      const totalTf = sortedQuestions.filter((q: ExamQuestion) => q.type === 'true_false').length;
      const totalMc = sortedQuestions.filter((q: ExamQuestion) => q.type === 'multiple_choice').length;

      const questionPages = buildQuestionPages(sortedQuestions);
      const omrShadingPages = buildOMRShadingPages(totalTf, totalMc);
      const totalShadingPages = omrShadingPages.length;
      const modelTotalPages = questionPages.length + totalShadingPages;
      const isLastModel = mIdx === models.length - 1;

      // ─ Question pages ─
      for (let pIdx = 0; pIdx < questionPages.length; pIdx++) {
        const isFirstQ = pIdx === 0;
        const isLastQ = pIdx === questionPages.length - 1;
        const isLastOverall = isLastQ && totalShadingPages === 0 && isLastModel;

        elements.push(
          <A4Page key={`m${mIdx}-q-${pIdx}`} isLast={isLastOverall}>
            <OMRMarkers />
            {isFirstQ && (
              <>
                <GovernmentHeader examId={examId} model={model} subject={subject} />
                <StudentInfoTable model={model} />
                <InstructionsTable />
              </>
            )}
            {renderQuestionContent(questionPages[pIdx])}
          </A4Page>,
        );
      }

      // ─ Shading sheet pages (OMR Design) ─
      for (let sIdx = 0; sIdx < omrShadingPages.length; sIdx++) {
        const isLastShading = sIdx === totalShadingPages - 1;
        const isLastOverall = isLastShading && isLastModel;

        elements.push(
          <A4Page key={`m${mIdx}-s-${sIdx}`} isLast={isLastOverall}>
            {renderOMRShadingPage(
              omrShadingPages[sIdx],
              model,
              examId,
              subject,
              totalShadingPages,
              sIdx,
            )}
          </A4Page>,
        );
      }

      // Edge case: model has no pages at all
      if (modelTotalPages === 0) {
        elements.push(
          <A4Page key={`m${mIdx}-empty`} isLast={isLastModel}>
            <OMRMarkers />
            <div style={{ textAlign: 'center', marginTop: '100mm', fontSize: '18px', color: '#999', fontWeight: 'normal' }}>
              لا توجد أسئلة في النموذج {model.modelNumber || mIdx + 1}
            </div>
          </A4Page>,
        );
      }
    }

    return elements;
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#525659', padding: '40px 0' }}>
      {/* ── Floating control buttons ── */}
      <div className="no-print" style={{ position: 'fixed', top: 20, left: 20, zIndex: 50, display: 'flex', gap: 8 }}>
        <Button onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <Printer size={18} /> طباعة جميع النماذج ({models.length})
        </Button>
        <Button variant="secondary" onClick={() => window.history.back()} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', color: '#374151', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <ArrowRight size={18} /> رجوع
        </Button>
      </div>

      {/* ── All pages ── */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Arial, sans-serif', fontWeight: 'bold', fontSize: '14px' }}>
        {renderAllPages()}
      </div>

      {/* ── Print CSS ── */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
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
          }
          @page {
            size: A4 portrait;
            margin: 0;
          }
          table {
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
