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
} from '../../print-utils';

export default function PrintModelPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', background: '#525659', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 style={{ width: 32, height: 32, color: '#fff', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: '#fff', fontSize: 18, marginRight: 12 }}>جاري التحميل...</p>
        </div>
      }
    >
      <PrintModelContent />
    </Suspense>
  );
}

function PrintModelContent() {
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
        const found = models.find((m: ExamModel) => m.id === modelId);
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
        <p style={{ color: '#fff', fontSize: 18 }}>جاري تحميل النموذج...</p>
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

  const sortedQuestions = [...model.questions].sort((a: ExamQuestion, b: ExamQuestion) => {
    const order: Record<string, number> = { true_false: 1, multiple_choice: 2, essay: 3 };
    return (order[a.type] || 99) - (order[b.type] || 99);
  });

  const totalTf = sortedQuestions.filter((q: ExamQuestion) => q.type === 'true_false').length;
  const totalMc = sortedQuestions.filter((q: ExamQuestion) => q.type === 'multiple_choice').length;

  const questionPages = buildQuestionPages(sortedQuestions);
  const omrShadingPages = buildOMRShadingPages(totalTf, totalMc);
  const totalShadingPages = omrShadingPages.length;
  const totalPages = questionPages.length + totalShadingPages;

  const subject = exam?.bank?.subject || exam?.title || 'مادة الاختبار';

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#525659', padding: '40px 0' }}>
      {/* Floating control buttons (hidden when printing) */}
      <div className="no-print" style={{ position: 'fixed', top: 20, left: 20, zIndex: 50, display: 'flex', gap: 8 }}>
        <Button onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <Printer size={18} /> طباعة النموذج
        </Button>
        <Button variant="secondary" onClick={() => window.history.back()} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', color: '#374151', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
          <ArrowRight size={18} /> رجوع
        </Button>
      </div>

      {/* All pages */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Arial, sans-serif', fontWeight: 'bold', fontSize: '14px' }}>

        {/* Question Pages */}
        {questionPages.map((pageItems, pageIdx) => {
          const isFirstQuestionPage = pageIdx === 0;
          const isLastQuestionPageOverall = pageIdx === questionPages.length - 1 && totalShadingPages === 0;

          return (
            <A4Page key={`q-${pageIdx}`} isLast={isLastQuestionPageOverall}>
              <OMRMarkers />
              {isFirstQuestionPage && (
                <>
                  <GovernmentHeader examId={examId} model={model} subject={subject} />
                  <StudentInfoTable model={model} />
                  <InstructionsTable />
                </>
              )}
              {renderQuestionContent(pageItems)}
            </A4Page>
          );
        })}

        {/* Shading Sheet Pages (OMR Design) */}
        {omrShadingPages.map((pageInfo, shadeIdx) => {
          const isLastShadingPage = shadeIdx === totalShadingPages - 1;

          return (
            <A4Page key={`s-${shadeIdx}`} isLast={isLastShadingPage}>
              {renderOMRShadingPage(
                pageInfo,
                model,
                examId,
                subject,
                totalShadingPages,
                shadeIdx,
              )}
            </A4Page>
          );
        })}

        {totalPages === 0 && (
          <A4Page isLast>
            <OMRMarkers />
            <div style={{ textAlign: 'center', marginTop: '100mm', fontSize: '18px', color: '#999', fontWeight: 'normal' }}>
              لا توجد أسئلة في هذا النموذج
            </div>
          </A4Page>
        )}
      </div>

      {/* Print CSS */}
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
            -webkit-text-size-adjust: 100% !important;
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
          td, th {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          svg {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
