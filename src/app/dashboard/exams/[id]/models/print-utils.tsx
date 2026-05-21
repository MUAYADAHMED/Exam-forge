'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

/* ────────────────────── Interfaces ────────────────────── */

export interface ExamQuestion {
  id: string;
  questionText: string;
  type: string;
  choices?: string;
  correctAnswer: string;
  questionOrder: number;
}

export interface ExamModel {
  id: string;
  name: string;
  modelNumber?: number;
  modelCode?: string;
  studentName?: string;
  seatNumber?: string;
  questions: ExamQuestion[];
}

export interface Exam {
  id: string;
  title: string;
  tfCount: number;
  mcCount: number;
  bank?: { name: string; subject: string };
}

/* ────────────────────── Height Constants (mm) ────────────────────── */

export const USABLE_HEIGHT = 277; // 297 - 20mm padding

// First question page overhead
const GOV_HEADER_H = 55;
const STUDENT_INFO_H = 12;
const INSTRUCTIONS_H = 12;
export const FIRST_PAGE_OVERHEAD = GOV_HEADER_H + STUDENT_INFO_H + INSTRUCTIONS_H; // ~79mm

// Subsequent question pages: no header, full usable height
export const CONTINUATION_PAGE_OVERHEAD = 0;

// Shading sheet first page overhead (gov header + student info, NO instructions)
export const SHADING_FIRST_OVERHEAD = GOV_HEADER_H + STUDENT_INFO_H; // ~67mm

// Content item heights
export const SECTION_HEADER_H = 10; // cyan/green banner
export const TF_ROW_H = 7; // single T/F question row
export const MCQ_ROW_H = 13; // question text row + choices row (2-row MCQ)
export const ESSAY_BLOCK_H = 50; // question text + answer box
export const BUBBLE_ROW_H = 10; // bubble row on shading sheet (compact)

/* ────────────────────── Pagination Types ────────────────────── */

export interface PageItem {
  kind: 'section_header' | 'question';
  sectionType?: 'tf' | 'mc' | 'essay';
  question?: ExamQuestion;
  globalIndex?: number;
}

export interface ShadingPageItem {
  kind: 'shading_section_header' | 'bubble_row';
  sectionType?: 'tf' | 'mc';
  count?: number;
  questionNumber?: number;
}

/* ────────────────────── Helpers ────────────────────── */

export function parseChoices(choices: string | null | undefined): string[] {
  if (!choices) return [];
  try {
    const p = JSON.parse(choices);
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

/* ────────────────────── mm-based Question Pagination ────────────────────── */

export function buildQuestionPages(sortedQuestions: ExamQuestion[]): PageItem[][] {
  const pages: PageItem[][] = [];
  let currentItems: PageItem[] = [];
  let remaining = USABLE_HEIGHT - FIRST_PAGE_OVERHEAD;
  let tfDone = false, mcDone = false, essayDone = false;
  let tfN = 0, mcN = 0, essayN = 0;

  const totalTf = sortedQuestions.filter(q => q.type === 'true_false').length;
  const totalMc = sortedQuestions.filter(q => q.type === 'multiple_choice').length;

  const flush = () => {
    if (currentItems.length > 0) {
      pages.push([...currentItems]);
      currentItems = [];
      remaining = USABLE_HEIGHT - CONTINUATION_PAGE_OVERHEAD;
    }
  };

  for (const q of sortedQuestions) {
    let h = 0;
    let gi = 0;

    if (q.type === 'true_false') {
      h = TF_ROW_H;
      gi = tfN + 1;
      if (!tfDone) h += SECTION_HEADER_H;
    } else if (q.type === 'multiple_choice') {
      h = MCQ_ROW_H;
      gi = totalTf + mcN + 1;
      if (!mcDone) h += SECTION_HEADER_H;
    } else {
      h = ESSAY_BLOCK_H;
      gi = totalTf + totalMc + essayN + 1;
      if (!essayDone) h += SECTION_HEADER_H;
    }

    // Only break page if this single item can't fit AND we already have content
    if (h > remaining && currentItems.length > 0) {
      flush();
    }

    // Section header
    if (q.type === 'true_false' && !tfDone) {
      currentItems.push({ kind: 'section_header', sectionType: 'tf' });
      tfDone = true;
    }
    if (q.type === 'multiple_choice' && !mcDone) {
      currentItems.push({ kind: 'section_header', sectionType: 'mc' });
      mcDone = true;
    }
    if (q.type === 'essay' && !essayDone) {
      currentItems.push({ kind: 'section_header', sectionType: 'essay' });
      essayDone = true;
    }

    currentItems.push({ kind: 'question', question: q, globalIndex: gi });
    remaining -= h;

    if (q.type === 'true_false') tfN++;
    else if (q.type === 'multiple_choice') mcN++;
    else essayN++;
  }

  flush();
  return pages;
}

/* ────────────────────── mm-based Shading Sheet Pagination ────────────────────── */

export function buildShadingPages(totalTf: number, totalMc: number): ShadingPageItem[][] {
  if (totalTf === 0 && totalMc === 0) return [];

  const pages: ShadingPageItem[][] = [];
  let currentItems: ShadingPageItem[] = [];
  let remaining = USABLE_HEIGHT - SHADING_FIRST_OVERHEAD;

  const flush = () => {
    if (currentItems.length > 0) {
      pages.push([...currentItems]);
      currentItems = [];
      remaining = USABLE_HEIGHT;
    }
  };

  // T/F section
  if (totalTf > 0) {
    if (SECTION_HEADER_H > remaining && currentItems.length > 0) flush();
    currentItems.push({ kind: 'shading_section_header', sectionType: 'tf', count: totalTf });
    remaining -= SECTION_HEADER_H;

    for (let i = 0; i < totalTf; i++) {
      if (BUBBLE_ROW_H > remaining && currentItems.length > 0) flush();
      currentItems.push({ kind: 'bubble_row', sectionType: 'tf', questionNumber: i + 1 });
      remaining -= BUBBLE_ROW_H;
    }
  }

  // MCQ section
  if (totalMc > 0) {
    if (SECTION_HEADER_H > remaining && currentItems.length > 0) flush();
    currentItems.push({ kind: 'shading_section_header', sectionType: 'mc', count: totalMc });
    remaining -= SECTION_HEADER_H;

    for (let i = 0; i < totalMc; i++) {
      if (BUBBLE_ROW_H > remaining && currentItems.length > 0) flush();
      currentItems.push({ kind: 'bubble_row', sectionType: 'mc', questionNumber: totalTf + i + 1 });
      remaining -= BUBBLE_ROW_H;
    }
  }

  flush();
  return pages;
}

/* ────────────────────── Bubble SVG Component (for questions) ────────────────────── */

export const Bubble = ({ size = 9, label }: { size?: number; label?: string }) => (
  <svg width={`${size}mm`} height={`${size}mm`} viewBox="0 0 48 48" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <circle cx="24" cy="24" r="19" fill="none" stroke="#000" strokeWidth="2" />
    {label && (
      <text x="24" y="30" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#000" fontFamily="Arial">
        {label}
      </text>
    )}
  </svg>
);

/* ────────────────────── Micro-Dot Patterns (per option) ────────────────────── */

const MICRODOT_PATTERNS: Record<string, string> = {
  '1': '5px 5px', '2': '7px 5px', '3': '5px 7px', '4': '4px 4px',
  'ص': '5px 5px', 'خ': '7px 5px',
};

/* ────────────────────── OMR Bubble with Micro-Dot Pattern (for shading sheet) ────────────────────── */

export function OMRBubble({ label, size = 26 }: { label: string; size?: number }) {
  const patternSize = MICRODOT_PATTERNS[label] || '5px 5px';
  return (
    <div
      data-q=""
      data-opt={label}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        border: '2.5px solid #000',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size <= 22 ? '7.5pt' : '8.5pt',
        fontWeight: 'bold',
        backgroundColor: '#fff',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {label}
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: 1,
        backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.20) 1.2px, transparent 1.2px)',
        backgroundSize: patternSize,
        backgroundPosition: 'center',
      }} />
    </div>
  );
}

export function OMRStatusBubble() {
  return (
    <div style={{
      width: '26px',
      height: '26px',
      border: '2.5px solid #000',
      borderRadius: '50%',
      backgroundColor: '#fff',
      position: 'relative',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.20) 1.2px, transparent 1.2px)',
        backgroundSize: '4px 4px',
        backgroundPosition: 'center',
      }} />
    </div>
  );
}

/* ────────────────────── Shared Sub-Components ────────────────────── */

export function OMRMarkers() {
  // Position at actual page corners (A4Page has 10mm padding, so offset by -10mm to reach edge,
  // then +3mm to sit 3mm inside the page edge for proper OMR alignment)
  const marker: React.CSSProperties = { position: 'absolute', width: '5mm', height: '5mm', backgroundColor: '#000' };
  return (
    <>
      <div style={{ ...marker, top: '-7mm', left: '-7mm' }} />
      <div style={{ ...marker, top: '-7mm', right: '-7mm' }} />
      <div style={{ ...marker, bottom: '-7mm', left: '-7mm' }} />
      <div style={{ ...marker, bottom: '-7mm', right: '-7mm' }} />
    </>
  );
}

export function GovernmentHeader({ examId, model, subject }: { examId: string; model: ExamModel; subject: string }) {
  const currentYear = new Date().getFullYear();
  const qrValue = JSON.stringify({
    examId,
    modelId: model.id,
    code: model.modelCode || `M${model.modelNumber || 1}`,
    seat: model.seatNumber || '',
  });

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '4px', border: '2px solid #000' }}>
      <tbody>
        <tr>
          <td rowSpan={5} style={{ width: '22%', border: '1px solid #000', padding: '3px', verticalAlign: 'middle' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: '36px', height: '28px', background: 'linear-gradient(135deg, #1a4d8c, #2d6ab8)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '3px' }}>
                <span style={{ color: '#fff', fontSize: '14px' }}>&#9733;</span>
              </div>
              <div style={{ fontSize: '10px', lineHeight: '1.25', fontWeight: 'bold' }}>
                الجمهورية اليمنية<br />وزارة التربية والتعليم<br />قطاع المناهج والتوجيه<br />اللجنة العليا للاختبارات
              </div>
            </div>
          </td>
          <td style={{ width: '12%', border: '1px solid #000', padding: '3px', fontSize: '12px' }}>المحافظة</td>
          <td colSpan={2} style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>النموذج {model.modelNumber || 1}</td>
          <td style={{ width: '12%', border: '1px solid #000', padding: '3px', fontSize: '12px' }}>المديرية</td>
          <td rowSpan={5} style={{ width: '20%', border: '1px solid #000', padding: '3px', verticalAlign: 'middle' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <QRCodeSVG value={qrValue} size={90} level="H" />
              <div style={{ fontSize: '8px', marginTop: '3px', fontWeight: 'bold', direction: 'ltr', color: '#333' }}>
                {model.modelCode || `M${model.modelNumber || 1}`}
              </div>
            </div>
          </td>
        </tr>
        <tr>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>المركز</td>
          <td colSpan={2} style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>مدرسة النور</td>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>التاريخ</td>
        </tr>
        <tr>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>الزمن</td>
          <td colSpan={2} style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>ثلاث ساعات</td>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>اليوم</td>
        </tr>
        <tr>
          <td colSpan={4} style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>
            اختبارات الشهادة الثانوية العامة للعام الدراسي {currentYear - 1}م / {currentYear}م
          </td>
        </tr>
        <tr>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>اسم المادة</td>
          <td colSpan={2} style={{ border: '1px solid #000', padding: '3px', fontSize: '16px' }}>{subject}</td>
          <td style={{ border: '1px solid #000', padding: '3px', fontSize: '12px' }}>رقم المظروف</td>
        </tr>
      </tbody>
    </table>
  );
}

export function StudentInfoTable({ model }: { model: ExamModel }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '3px', border: '2px solid #000' }}>
      <tbody>
        <tr>
          <td style={{ width: '10%', border: '1px solid #000', padding: '3px', fontSize: '12px' }}>الاسم</td>
          <td style={{ width: '45%', border: '1px solid #000', padding: '3px', textAlign: 'right', paddingLeft: '12px', fontSize: '12px' }}>{model.studentName || ''}</td>
          <td style={{ width: '15%', border: '1px solid #000', padding: '3px', fontSize: '12px' }}>رقم الجلوس</td>
          <td style={{ width: '30%', border: '1px solid #000', padding: '3px', fontFamily: 'monospace', fontSize: '12px' }}>{model.seatNumber || ''}</td>
        </tr>
      </tbody>
    </table>
  );
}

export function InstructionsTable() {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '4px', border: '2px solid #000' }}>
      <tbody>
        <tr>
          <td style={{ width: '18%', fontSize: '13px', border: '1px solid #000', padding: '3px' }}>تعليمات هامة جداً</td>
          <td style={{ textAlign: 'right', fontSize: '11px', lineHeight: '1.5', paddingRight: '8px', border: '1px solid #000', padding: '3px' }}>
            1 - تأكد من وجود اسمك في ورقتي الأسئلة والإجابة &nbsp; 2 - استخدم القلم الجاف الأسود أو الأزرق لتظليل الإجابة<br />
            3 - تظليل أكثر من إجابة واحدة يلغي درجة السؤال &nbsp; 4 - يُمنع اصطحاب التلفون ( الجوال ) إلى قاعة الاختبار
          </td>
          <td style={{ width: '10%', border: '1px solid #000', padding: '3px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ width: '36px', height: '36px', border: '3px solid #dc2626', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                <span style={{ position: 'absolute', width: '100%', height: '3px', background: '#dc2626', transform: 'rotate(-45deg)' }} />
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/* ────────────────────── Question Content Renderer ────────────────────── */

export function renderQuestionContent(items: PageItem[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let curType: string | null = null;
  let curQs: { question: ExamQuestion; globalIndex: number }[] = [];
  let nodeIdx = 0;

  const flushQs = () => {
    if (curQs.length === 0) return;

    if (curType === 'true_false') {
      nodes.push(
        <table key={`tf-${nodeIdx++}`} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', marginBottom: '4px', border: '2px solid #000' }}>
          <tbody>
            {curQs.map(item => (
              <tr key={item.question.id}>
                <td style={{ width: '30px', textAlign: 'center', border: '1px solid #000', borderRight: '2px solid #000', padding: '4px', fontWeight: 'bold', fontSize: '13px' }}>
                  {item.globalIndex}
                </td>
                <td style={{ width: '40px', textAlign: 'center', border: '1px solid #000', padding: '4px', fontSize: '12px' }}>( &nbsp;&nbsp; )</td>
                <td style={{ border: '1px solid #000', padding: '4px', textAlign: 'right', fontSize: '12px' }}>{item.question.questionText}</td>
              </tr>
            ))}
          </tbody>
        </table>,
      );
    } else if (curType === 'multiple_choice') {
      nodes.push(
        <table key={`mc-${nodeIdx++}`} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', marginBottom: '4px', border: '2px solid #000' }}>
          <tbody>
            {curQs.map(item => {
              const choices = parseChoices(item.question.choices);
              return (
                <React.Fragment key={item.question.id}>
                  <tr>
                    <td rowSpan={2} style={{ width: '30px', border: '1px solid #000', borderRight: '2px solid #000', borderBottom: '2px solid #000', padding: '3px', fontWeight: 'bold', fontSize: '13px' }}>
                      {item.globalIndex}
                    </td>
                    <td colSpan={8} style={{ textAlign: 'right', paddingRight: '8px', background: '#fcfcfc', border: '1px solid #000', padding: '3px', fontSize: '12px' }}>
                      {item.question.questionText}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '2px solid #000' }}>
                    {choices.map((choice: string, cIdx: number) => (
                      <React.Fragment key={cIdx}>
                        <td style={{ border: '1px solid #000', padding: '3px', fontWeight: 'bold', fontSize: '11px' }}>{cIdx + 1}</td>
                        <td style={{ border: '1px solid #000', padding: '3px', textAlign: 'right', fontSize: '11px' }}>{choice}</td>
                      </React.Fragment>
                    ))}
                    {Array.from({ length: Math.max(0, 4 - choices.length) }).map((_, idx) => (
                      <React.Fragment key={`empty-${idx}`}>
                        <td style={{ border: '1px solid #000', padding: '3px' }} />
                        <td style={{ border: '1px solid #000', padding: '3px' }} />
                      </React.Fragment>
                    ))}
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>,
      );
    } else if (curType === 'essay') {
      nodes.push(
        <div key={`essay-${nodeIdx++}`} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {curQs.map(item => (
            <div key={item.question.id} style={{ border: '2px solid #000', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ background: '#f9fafb', padding: '4px 6px', borderBottom: '1px solid #000', textAlign: 'right', fontSize: '12px' }}>
                <span style={{ marginLeft: '6px', fontWeight: '900' }}>{item.globalIndex} -</span>
                {item.question.questionText}
              </div>
              <div style={{ height: '35mm', background: '#fff', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '6px', right: '6px', fontSize: '9px', color: '#d1d5db' }}>أجب هنا...</div>
              </div>
            </div>
          ))}
        </div>,
      );
    }

    curQs = [];
    curType = null;
  };

  for (const item of items) {
    if (item.kind === 'section_header') {
      flushQs();

      if (item.sectionType === 'tf') {
        nodes.push(
          <div key={`sh-tf-${nodeIdx++}`} style={{ background: '#00ffff', border: '2px solid #000', borderRadius: '8px', padding: '4px', textAlign: 'center', fontSize: '13px', marginBottom: '4px' }}>
            ظلل في ورقة الإجابة الدائرة التي تحتوي على الحرف ( ص ) للإجابة الصحيحة والحرف ( خ ) للإجابة الخطأ بحسب رقم الفقرة لكل مما يأتي ( درجة لكل فقرة )
          </div>,
        );
      } else if (item.sectionType === 'mc') {
        nodes.push(
          <div key={`sh-mc-${nodeIdx++}`} style={{ background: '#00ffff', border: '2px solid #000', borderRadius: '8px', padding: '4px', textAlign: 'center', fontSize: '13px', marginBottom: '4px', marginTop: '4px' }}>
            اختر الإجابة الصحيحة ثم ظلل في ورقة الإجابة الدائرة بحسب الاختيار ورقم الفقرة لكل مما يأتي ( درجتان لكل فقرة )
          </div>,
        );
      } else if (item.sectionType === 'essay') {
        nodes.push(
          <div key={`sh-essay-${nodeIdx++}`} style={{ background: '#ccffcc', border: '2px solid #000', borderRadius: '8px', padding: '4px', textAlign: 'center', fontSize: '13px', marginBottom: '4px', marginTop: '4px' }}>
            القسم الثالث: الأسئلة المقالية - أجب باختصار في المساحة المخصصة (5 درجات لكل فقرة)
          </div>,
        );
      }
    } else if (item.kind === 'question' && item.question) {
      if (curType !== item.question.type) {
        flushQs();
        curType = item.question.type;
      }
      curQs.push({ question: item.question, globalIndex: item.globalIndex! });
    }
  }

  flushQs();
  return nodes;
}

/* ────────────────────── Shading Sheet Content Renderer (OMR Design) ────────────────────── */

export function renderShadingContent(items: ShadingPageItem[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let nodeIdx = 0;
  let currentSection: 'tf' | 'mc' | null = null;
  let currentRows: { qNum: number; sectionType: 'tf' | 'mc' }[] = [];

  const flushRows = () => {
    if (currentRows.length === 0) return;
    const sectionType = currentRows[0].sectionType;

    // Black header bar for section
    const title = sectionType === 'tf' ? 'صح / خطأ (T/F)' : 'اختيار من متعدد (MCQ)';
    const options = sectionType === 'tf' ? ['ص', 'خ'] : ['1', '2', '3', '4'];

    nodes.push(
      <div key={`omr-section-${nodeIdx++}`} style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{
          backgroundColor: '#000',
          color: '#fff',
          textAlign: 'center',
          fontWeight: 'bold',
          fontSize: '9.5pt',
          padding: '5px',
          marginBottom: '6px',
        }}>
          {title}
        </div>
        {currentRows.map((row) => (
          <div key={row.qNum} style={{
            display: 'flex',
            alignItems: 'center',
            height: '8.5mm',
            marginBottom: '1px',
          }}>
            <div style={{
              width: '9mm',
              fontWeight: 'bold',
              fontSize: '11pt',
              textAlign: 'center',
              fontFamily: 'Times New Roman, TimesNewRoman, serif',
              direction: 'ltr',
              display: 'inline-block',
              flexShrink: 0,
            }}>
              {row.qNum}
            </div>
            <div style={{
              display: 'flex',
              gap: '12px',
              alignItems: 'center',
            }}>
              {options.map(opt => (
                <OMRBubble key={opt} label={opt} />
              ))}
            </div>
          </div>
        ))}
      </div>,
    );

    currentRows = [];
    currentSection = null;
  };

  for (const item of items) {
    if (item.kind === 'shading_section_header') {
      flushRows();
      // Add section info header (cyan banner)
      if (item.sectionType === 'tf') {
        nodes.push(
          <div key={`ssh-tf-${nodeIdx++}`} style={{
            background: '#00ffff',
            border: '2px solid #000',
            borderRadius: '8px',
            padding: '4px 6px',
            textAlign: 'center',
            fontSize: '13px',
            marginBottom: '6px',
            fontWeight: 'bold',
          }}>
            القسم الأول: أسئلة صح وخطأ — ظلل الدائرة المناسبة ({item.count || 0} فقرات)
          </div>,
        );
      } else if (item.sectionType === 'mc') {
        nodes.push(
          <div key={`ssh-mc-${nodeIdx++}`} style={{
            background: '#00ffff',
            border: '2px solid #000',
            borderRadius: '8px',
            padding: '4px 6px',
            textAlign: 'center',
            fontSize: '13px',
            marginBottom: '6px',
            marginTop: '4px',
            fontWeight: 'bold',
          }}>
            القسم الثاني: أسئلة الاختيار من متعدد — ظلل الدائرة المناسبة ({item.count || 0} فقرات)
          </div>,
        );
      }
    } else if (item.kind === 'bubble_row') {
      if (currentSection !== item.sectionType) {
        flushRows();
        currentSection = item.sectionType as 'tf' | 'mc';
      }
      currentRows.push({
        qNum: item.questionNumber!,
        sectionType: item.sectionType as 'tf' | 'mc',
      });
    }
  }

  flushRows();
  return nodes;
}

/* ────────────────────── A4 Page Wrapper ────────────────────── */

export function A4Page({
  children,
  isLast,
  style,
}: {
  children: React.ReactNode;
  isLast: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        width: '210mm',
        minHeight: '297mm',
        maxHeight: '297mm',
        padding: '10mm',
        background: '#fff',
        boxSizing: 'border-box',
        position: 'relative',
        pageBreakAfter: isLast ? 'auto' : 'always',
        breakAfter: isLast ? 'auto' : 'page',
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   OMR SHADING SHEET — Shared Components & Rendering
   (Design matches reference images — with black corner alignment squares)
   ═══════════════════════════════════════════════════════════════ */

export interface OMRShadingPageInfo {
  type: 'first' | 'continuation';
  tfCount: number;
  mcCount: number;
  tfStart: number;
  mcStart: number;
  mcCol1Count?: number;
  mcCol2Count?: number;
}

const _OMR_ROW_H = 8.5; // mm per bubble row
const _OMR_SEC_H = 11;  // mm per section header bar

export function buildOMRShadingPages(totalTf: number, totalMc: number): OMRShadingPageInfo[] {
  if (totalTf === 0 && totalMc === 0) return [];
  const pages: OMRShadingPageInfo[] = [];

  const secH = _OMR_SEC_H;
  const rowH = _OMR_ROW_H;
  const firstAvail = 297 - 74;

  // 3-column layout: T/F | MCQ-col1 | MCQ-col2 (side by side)
  // Height = max(T/F column height, MCQ half-column height)
  const tfH = totalTf > 0 ? secH + totalTf * rowH : 0;
  const mcHalfRows = totalMc > 0 ? Math.ceil(totalMc / 2) : 0;
  const mcH = totalMc > 0 ? secH + mcHalfRows * rowH : 0;
  const needed = Math.max(tfH, mcH);

  if (needed <= firstAvail) {
    // Everything fits on one page with 3-column layout
    const mcCol1 = totalMc > 0 ? Math.ceil(totalMc / 2) : 0;
    const mcCol2 = totalMc > 0 ? totalMc - mcCol1 : 0;
    return [{
      type: 'first', tfCount: totalTf, mcCount: totalMc,
      tfStart: 1, mcStart: totalTf + 1,
      mcCol1Count: mcCol1, mcCol2Count: mcCol2,
    }];
  }

  // Overflow: fit as much as possible on first page
  let tfF = totalTf;
  let mcF = 0;
  let remaining = firstAvail;

  if (totalTf > 0) {
    remaining -= secH;
    const maxTf = Math.floor(remaining / rowH);
    tfF = Math.min(totalTf, maxTf);
    remaining -= tfF * rowH;
  }
  if (totalMc > 0 && remaining > secH + rowH) {
    remaining -= secH;
    const mcRowsFit = Math.floor(remaining / rowH);
    mcF = Math.min(totalMc, mcRowsFit * 2);
  }

  const mcCol1 = Math.ceil(mcF / 2);
  const mcCol2 = mcF - mcCol1;
  pages.push({
    type: 'first', tfCount: tfF, mcCount: mcF,
    tfStart: 1, mcStart: totalTf + 1,
    mcCol1Count: mcCol1, mcCol2Count: mcCol2,
  });

  let mcOffset = mcF;
  while (mcOffset < totalMc) {
    const cA = 297 - 24 - 15;
    const mcCont = Math.min(totalMc - mcOffset, Math.floor(cA / rowH));
    pages.push({
      type: 'continuation', tfCount: 0, mcCount: mcCont,
      tfStart: 1, mcStart: totalTf + mcOffset + 1,
    });
    mcOffset += mcCont;
  }

  return pages;
}

/* ─── Internal: OMR Bubble Row ─── */
function _omrBubbleRow({ qNum, options, bubbleSize }: { qNum: number; options: string[]; bubbleSize?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: '8.5mm', marginBottom: '1px' }}>
      <div style={{
        width: '8mm', fontWeight: 'bold', fontSize: '10pt', textAlign: 'center',
        fontFamily: 'Times New Roman, TimesNewRoman, serif', direction: 'ltr', flexShrink: 0,
      }}>
        {qNum}
      </div>
      <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
        {options.map(opt => <OMRBubble key={opt} label={opt} size={bubbleSize || 26} />)}
      </div>
    </div>
  );
}

/* ─── Internal: Compact T/F Bubble Row (normal bubble size, narrow column) ─── */
function _omrCompactTFRow({ qNum }: { qNum: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: '8.5mm', marginBottom: '1px' }}>
      <div style={{
        width: '7mm', fontWeight: 'bold', fontSize: '9.5pt', textAlign: 'center',
        fontFamily: 'Times New Roman, TimesNewRoman, serif', direction: 'ltr', flexShrink: 0,
      }}>
        {qNum}
      </div>
      <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
        <OMRBubble label="ص" size={26} />
        <OMRBubble label="خ" size={26} />
      </div>
    </div>
  );
}

/* ─── Internal: OMR Section Column ─── */
function _omrSectionColumn({ title, startNum, count, options, bubbleSize }: {
  title: string; startNum: number; count: number; options: string[]; bubbleSize?: number;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{
        backgroundColor: '#000', color: '#fff', textAlign: 'center',
        fontWeight: 'bold', fontSize: '9pt', padding: '4px', marginBottom: '4px',
      }}>
        {title}
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <_omrBubbleRow key={startNum + i} qNum={startNum + i} options={options} bubbleSize={bubbleSize} />
      ))}
    </div>
  );
}

/* ─── OMR Side Panel (Student Info) ─── */
export function OMRSidePanel({ subject, studentName, seatNumber }: {
  subject: string; studentName: string; seatNumber: string;
}) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4mm' }}>
      {/* Data Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000' }}>
        <tbody>
          <tr>
            <td style={{ backgroundColor: '#e8e8e8', fontWeight: 'bold', width: '28mm', textAlign: 'right', border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>المادة</td>
            <td style={{ border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>{subject}</td>
          </tr>
          <tr>
            <td style={{ backgroundColor: '#e8e8e8', fontWeight: 'bold', width: '28mm', textAlign: 'right', border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>المحافظة</td>
            <td style={{ border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>أمانة العاصمة</td>
          </tr>
          <tr>
            <td style={{ backgroundColor: '#e8e8e8', fontWeight: 'bold', width: '28mm', textAlign: 'right', border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>المركز</td>
            <td style={{ border: '1.5px solid #000', padding: '5px 8px', fontSize: '10pt' }}>مدرسة النور</td>
          </tr>
          <tr>
            <td colSpan={2} style={{ height: '18mm', verticalAlign: 'top', fontSize: '11pt', border: '1.5px solid #000', padding: '5px 8px' }}>
              <strong>الاسم:</strong> <span>{studentName}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Seat Number Box */}
      <div style={{ border: '2.5px solid #000', textAlign: 'center', padding: '10px', backgroundColor: '#fff' }}>
        <div style={{ backgroundColor: '#000', color: '#fff', fontSize: '9.5pt', padding: '4px', marginBottom: '6px', fontWeight: 'bold' }}>
          رقم الجلوس / Seat No.
        </div>
        <div style={{
          fontSize: '28pt', fontWeight: 'bold',
          fontFamily: 'Times New Roman, TimesNewRoman, serif',
          letterSpacing: '5px', direction: 'ltr', display: 'block',
        }}>
          {seatNumber}
        </div>
      </div>

      {/* Student Status */}
      <div style={{ border: '2px solid #000', padding: '8px', backgroundColor: '#fff' }}>
        <div style={{ textAlign: 'center', borderBottom: '2px solid #000', marginBottom: '8px', fontWeight: 'bold', fontSize: '10pt', paddingBottom: '4px' }}>
          حالة الطالب / Student Status
        </div>
        {[
          { label: 'طالب غائب (Absent)' },
          { label: 'حالة غش (Cheating)' },
          { label: 'شطب الإجابة (Cancel)' },
        ].map((s, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: i < 2 ? '10px' : 0, fontSize: '9.5pt', fontWeight: 'bold',
          }}>
            <span>{s.label}</span>
            <OMRStatusBubble />
          </div>
        ))}
      </div>

      {/* Stamp Area */}
      <div style={{
        border: '2px dashed #000', height: '32mm',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', fontSize: '9pt', color: '#444', backgroundColor: '#fafafa',
      }}>
        ختم المركز الامتحاني الرسمي<br />
        <span style={{ fontFamily: 'Times New Roman, serif', direction: 'ltr', display: 'inline-block' }}>Official Examination Stamp</span>
      </div>
    </div>
  );
}

/* ─── OMR Sheet Header ─── */
export function OMRSheetHeader({ model, examId, subject }: {
  model: ExamModel; examId: string; subject: string;
}) {
  const qrData = JSON.stringify({
    t: model.modelCode || `M${model.modelNumber || 1}`,
    s: model.seatNumber || '',
    e: examId,
    v: '2.0',
  });

  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
      borderBottom: '3px solid #000', paddingBottom: '8px', marginBottom: '6mm', marginTop: '3mm',
    }}>
      {/* Right: Government text */}
      <div style={{ fontSize: '11pt', fontWeight: 'bold', lineHeight: '1.5', textAlign: 'right' }}>
        الجمهورية اليمنية<br />
        وزارة التربية والتعليم<br />
        اللجنة العليا للاختبارات
      </div>

      {/* Center: Title */}
      <div style={{ textAlign: 'center', flex: 1 }}>
        <h1 style={{ fontSize: '15pt', margin: 0, fontWeight: 'bold' }}>نموذج إجابة Micro-Dot</h1>
        <div style={{
          fontSize: '9pt', fontWeight: 'bold',
          fontFamily: 'Times New Roman, TimesNewRoman, serif',
          marginTop: '2px', direction: 'ltr', display: 'inline-block',
        }}>
          Next-Gen OMR Answer Sheet v2.0
        </div>
      </div>

      {/* Left: QR Code */}
      <div style={{ textAlign: 'center', fontFamily: 'Times New Roman, TimesNewRoman, serif', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '26mm', height: '26mm', border: '2px solid #000', padding: '2px',
          backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <QRCodeSVG value={qrData} size={90} level="H" />
        </div>
        <div style={{ fontSize: '7pt', fontWeight: 'bold', marginTop: '3px', fontFamily: 'Times New Roman, TimesNewRoman, serif' }}>
          ID: {model.seatNumber || '-'}
        </div>
      </div>
    </div>
  );
}

/* ─── OMR Sheet Instructions ─── */
export function OMRSheetInstructions() {
  return (
    <div style={{
      marginTop: '5mm', border: '2.5px solid #000', padding: '10px 14px',
      fontSize: '9pt', lineHeight: '1.7', backgroundColor: '#fffef0',
    }}>
      <div style={{ fontWeight: 'bold', fontSize: '10pt', marginBottom: '4px', borderBottom: '1px solid #000', paddingBottom: '3px', display: 'inline-block' }}>
        تعليمات إلزامية / Critical Instructions:
      </div>
      <div><span style={{ color: '#cc0000', fontWeight: 'bold' }}>1.</span> يمكنك استخدام <strong>أي قلم</strong> (أسود / أزرق / أحمر / HB) - المهم <strong>التظليل الكامل</strong>.</div>
      <div><span style={{ color: '#cc0000', fontWeight: 'bold' }}>2.</span> ظلل الدائرة <strong>بالكامل</strong> ● دون الخروج عن الحدود.</div>
      <div><span style={{ color: '#cc0000', fontWeight: 'bold' }}>3.</span> <strong>ممنوع</strong> الكتابة أو التوقيع أو الطي في مناطق التظليل.</div>
      <div><span style={{ color: '#cc0000', fontWeight: 'bold' }}>4.</span> لتغيير الإجابة: امسح القديمة تماماً ثم ظلل الجديدة.</div>
      <div><span style={{ color: '#cc0000', fontWeight: 'bold' }}>5.</span> تأكد من مطابقة رقم الجلوس المطبوع مع رقمك الشخصي.</div>
      <div style={{ marginTop: '6px', backgroundColor: '#e8f4e8', padding: '4px', border: '1px solid #2d8a2d' }}>
        <span style={{ color: '#2d8a2d', fontWeight: 'bold' }}>✓ ميزة Micro-Dot:</span> النظام يتعرف على إجابتك بأي قلم وفي أي إضاءة.
      </div>
    </div>
  );
}

/* ─── Render Complete OMR Shading Page Content ─── */

export function renderOMRShadingPage(
  pageInfo: OMRShadingPageInfo,
  model: ExamModel,
  examId: string,
  subject: string,
  totalPages: number,
  pageIndex: number,
): React.ReactNode {
  if (pageInfo.type === 'first') {
    const mcCol1 = pageInfo.mcCol1Count ?? Math.ceil(pageInfo.mcCount / 2);
    const mcCol2 = pageInfo.mcCol2Count ?? pageInfo.mcCount - mcCol1;
    const is3Col = pageInfo.tfCount > 0 && pageInfo.mcCount > 0;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', position: 'relative' }}>
        <OMRMarkers />
        <OMRSheetHeader model={model} examId={examId} subject={subject} />

        <div style={{ display: 'flex', gap: '4mm', flex: 1 }}>
          {/* Bubble Grid - 3 columns: T/F (narrow) | MCQ-1 | MCQ-2 */}
          <div style={{
            flex: '2.7',
            display: 'flex',
            gap: '2mm',
            border: '2px solid #000',
            padding: '5px',
          }}>
            {/* T/F Column - narrow width, normal bubble size */}
            {pageInfo.tfCount > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: is3Col ? '0.4' : '1' }}>
                <div style={{
                  backgroundColor: '#000', color: '#fff', textAlign: 'center',
                  fontWeight: 'bold', fontSize: '8pt', padding: '4px', marginBottom: '4px',
                }}>
                  صح / خطأ
                </div>
                {Array.from({ length: pageInfo.tfCount }).map((_, i) => (
                  <_omrCompactTFRow key={pageInfo.tfStart + i} qNum={pageInfo.tfStart + i} />
                ))}
              </div>
            )}

            {/* MCQ Section - split into 2 sub-columns, normal bubble size */}
            {pageInfo.mcCount > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: is3Col ? '1' : undefined }}>
                <div style={{
                  backgroundColor: '#000', color: '#fff', textAlign: 'center',
                  fontWeight: 'bold', fontSize: '8.5pt', padding: '4px', marginBottom: '4px',
                }}>
                  اختيار من متعدد (MCQ)
                </div>
                <div style={{ display: 'flex', gap: '2mm' }}>
                  {/* MCQ Part 1 */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {Array.from({ length: mcCol1 }).map((_, i) => (
                      <_omrBubbleRow key={pageInfo.mcStart + i} qNum={pageInfo.mcStart + i} options={['1', '2', '3', '4']} bubbleSize={26} />
                    ))}
                  </div>
                  {/* MCQ Part 2 */}
                  {mcCol2 > 0 && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      {Array.from({ length: mcCol2 }).map((_, i) => (
                        <_omrBubbleRow key={pageInfo.mcStart + mcCol1 + i} qNum={pageInfo.mcStart + mcCol1 + i} options={['1', '2', '3', '4']} bubbleSize={26} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <OMRSidePanel
            subject={subject}
            studentName={model.studentName || ''}
            seatNumber={model.seatNumber || '-------'}
          />
        </div>

        <OMRSheetInstructions />
      </div>
    );
  }

  // Continuation page
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', position: 'relative' }}>
      <OMRMarkers />
      {/* Mini Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderBottom: '2px solid #000', paddingBottom: '4px', marginBottom: '4mm',
      }}>
        <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>ورقة الإجابة - صفحة {pageIndex + 1}</div>
        <div style={{ fontSize: '10pt', fontWeight: 'bold', fontFamily: 'Times New Roman, serif', direction: 'ltr' }}>{subject}</div>
        <div style={{ fontSize: '9pt', fontWeight: 'bold' }}>رقم الجلوس: {model.seatNumber || '-'}</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4mm', flex: 1 }}>
        {pageInfo.tfCount > 0 && (
          <div>
            <div style={{ backgroundColor: '#000', color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: '9.5pt', padding: '5px', marginBottom: '6px' }}>
              صح / خطأ (T/F) — تابع
            </div>
            <div style={{ border: '2px solid #000', padding: '10px' }}>
              {Array.from({ length: pageInfo.tfCount }).map((_, i) => (
                <_omrBubbleRow key={pageInfo.tfStart + i} qNum={pageInfo.tfStart + i} options={['ص', 'خ']} />
              ))}
            </div>
          </div>
        )}
        {pageInfo.mcCount > 0 && (
          <div>
            <div style={{ backgroundColor: '#000', color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: '9.5pt', padding: '5px', marginBottom: '6px' }}>
              اختيار من متعدد (MCQ) — تابع
            </div>
            <div style={{ border: '2px solid #000', padding: '10px' }}>
              {Array.from({ length: pageInfo.mcCount }).map((_, i) => (
                <_omrBubbleRow key={pageInfo.mcStart + i} qNum={pageInfo.mcStart + i} options={['1', '2', '3', '4']} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', marginTop: '6mm', fontSize: '11px', color: '#555', fontWeight: 'normal' }}>
        ورقة الإجابة - صفحة {pageIndex + 1} من {totalPages}
      </div>
    </div>
  );
}
