import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import fs from 'fs';
import path from 'path';

// ==================== FONT SETUP ====================

const FONT_DIR = path.join(process.cwd(), 'public', 'fonts');

interface FontFile {
  data: string; // base64
  family: string;
  style: string;
}

let _cachedFonts: FontFile[] | null = null;

function loadFonts(): FontFile[] {
  if (_cachedFonts) return _cachedFonts;

  const regularPath = path.join(FONT_DIR, 'NotoSansArabic-Regular.ttf');
  const boldPath = path.join(FONT_DIR, 'NotoSansArabic-Bold.ttf');

  const regular = fs.readFileSync(regularPath);
  const bold = fs.existsSync(boldPath) ? fs.readFileSync(boldPath) : regular;

  _cachedFonts = [
    {
      data: regular.toString('base64'),
      family: 'NotoSansArabic',
      style: 'normal',
    },
    {
      data: bold.toString('base64'),
      family: 'NotoSansArabic',
      style: 'bold',
    },
  ];

  return _cachedFonts;
}

function createDoc(): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const fonts = loadFonts();

  for (const font of fonts) {
    doc.addFileToVFS(`${font.family}-${font.style}.ttf`, font.data);
    doc.addFont(
      `${font.family}-${font.style}.ttf`,
      font.family,
      font.style,
    );
  }

  doc.setFont('NotoSansArabic', 'normal');
  return doc;
}

// ==================== ARABIC TEXT HELPERS ====================

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { convertArabic } = require('arabic-reshaper');

/**
 * Reshape Arabic text for proper letter joining
 */
function reshape(text: string): string {
  if (!text) return text;
  return convertArabic(text);
}

/**
 * Reverse word order for RTL display in jsPDF.
 * jsPDF renders text LTR, so we reverse the word order
 * so Arabic text appears correctly when read right-to-left.
 */
function rtl(text: string): string {
  if (!text) return text;
  return text.split(' ').reverse().join(' ');
}

/**
 * Combined: reshape + RTL word reversal
 */
function ar(text: string): string {
  return rtl(reshape(text));
}

// ==================== COLOR CONSTANTS ====================

const COLORS = {
  primary: [79, 70, 229] as [number, number, number],     // #4f46e5 (indigo-600)
  primaryHex: '#4f46e5',
  primaryLight: '#eef2ff',
  green: [22, 163, 74] as [number, number, number],        // #16a34a
  greenHex: '#16a34a',
  blue: [37, 99, 235] as [number, number, number],          // #2563eb
  blueHex: '#2563eb',
  yellow: [202, 138, 4] as [number, number, number],       // #ca8a04
  yellowHex: '#ca8a04',
  orange: [249, 115, 22] as [number, number, number],     // #f97316
  orangeHex: '#f97316',
  red: [220, 38, 38] as [number, number, number],          // #dc2626
  redHex: '#dc2626',
  gray: [55, 65, 81] as [number, number, number],          // #374151
  grayHex: '#374151',
  grayLight: [156, 163, 175] as [number, number, number],  // #9ca3af
  grayLightHex: '#9ca3af',
  white: '#ffffff',
  border: '#e5e7eb',
  amberBg: '#fffbeb',
  amberText: '#92400e',
  greenBg: '#f0fdf4',
  blueBg: '#eff6ff',
  yellowBg: '#fefce8',
  orangeBg: '#fff7ed',
  redBg: '#fef2f2',
  primaryBg: '#eef2ff',
  grayBg: '#f9fafb',
};

// ==================== GRADE HELPERS ====================
// Uses grading.ts for unified thresholds (consistent with GradingScale table).
import { getGradingScale, type GradeInfo } from '@/lib/grading';

/** Hex color to RGB tuple for jsPDF */
function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.substring(0, 2), 16),
    parseInt(c.substring(2, 4), 16),
    parseInt(c.substring(4, 6), 16),
  ];
}

// ═══════════════════════════════════════════════════════════════

// ==================== RESULTS PDF ====================

export interface ResultRow {
  studentName?: string;
  totalScore: number;
  maxScore: number;
  percentage?: number;
  correctAnswers?: number;
  wrongAnswers?: number;
  unanswered?: number;
}

export interface ResultsPDFData {
  schoolName: string;
  examTitle?: string;
  date: string;
  results: ResultRow[];
}

export async function createResultsPDF(data: ResultsPDFData): Promise<Buffer> {
  const doc = createDoc();
  const { schoolName, examTitle, date, results } = data;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;

  // Load unified grading scale from database
  const gradingScale = await getGradingScale();

  // Helper to look up grade info from the scale
  const findGrade = (pct: number): GradeInfo =>
    gradingScale.find(g => pct >= g.minScore && pct <= g.maxScore) || gradingScale[gradingScale.length - 1];
  const contentWidth = pageWidth - margin * 2;

  // Calculate stats using grading scale
  const percentages = results.map((r) => r.percentage || 0);
  const total = percentages.length;
  const avg = total > 0 ? percentages.reduce((a, b) => a + b, 0) / total : 0;
  const highest = total > 0 ? Math.max(...percentages) : 0;
  const lowest = total > 0 ? Math.min(...percentages) : 0;
  const passThreshold = gradingScale.find(g => !g.passMark)?.minScore ?? 60;
  const passRate = total > 0 ? (percentages.filter((p) => p >= passThreshold).length / total) * 100 : 0;

  // Count per grade using the scale
  const excellent = percentages.filter((p) => findGrade(p).label === gradingScale[0]?.label).length;
  const veryGood = percentages.filter((p) => findGrade(p).label === gradingScale[1]?.label).length;
  const goodCount = percentages.filter((p) => findGrade(p).label === gradingScale[2]?.label).length;
  const acceptable = percentages.filter((p) => findGrade(p).label === gradingScale[3]?.label).length;
  const poor = total - excellent - veryGood - goodCount - acceptable;

  // Sort by percentage descending
  const sorted = [...results].sort((a, b) => (b.percentage || 0) - (a.percentage || 0));

  // ---- HEADER ----
  let y = 15;

  // School name
  doc.setFontSize(18);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text(ar(schoolName), pageWidth / 2, y, { align: 'center' });
  y += 8;

  // Subtitle
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0646\u062A\u0627\u0626\u062C - Exam Forge'), pageWidth / 2, y, { align: 'center' }); // تقرير النتائج
  y += 6;

  // Exam title
  if (examTitle) {
    doc.setFontSize(12);
    doc.setFont('NotoSansArabic', 'bold');
    doc.setTextColor(...COLORS.primary);
    doc.text(ar(examTitle), pageWidth / 2, y, { align: 'center' });
    y += 6;
  }

  // Date
  doc.setFontSize(9);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.grayLight);
  doc.text(ar(`\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${date}`), pageWidth / 2, y, { align: 'center' }); // تاريخ التقرير
  y += 3;

  // Header line
  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // ---- STATS CARDS ----
  const cardWidth = (contentWidth - 9) / 4; // 4 cards with 3mm gaps
  const cardHeight = 16;
  const stats = [
    { label: '\u0627\u0644\u0645\u062A\u0648\u0633\u0637', value: `${avg.toFixed(1)}%`, color: COLORS.primaryHex, bg: COLORS.primaryBg },
    { label: '\u0627\u0644\u0623\u0639\u0644\u0649', value: `${highest.toFixed(1)}%`, color: COLORS.greenHex, bg: COLORS.greenBg },
    { label: '\u0627\u0644\u0623\u062F\u0646\u0649', value: `${lowest.toFixed(1)}%`, color: COLORS.redHex, bg: COLORS.redBg },
    { label: '\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u062C\u0627\u062D', value: `${passRate.toFixed(1)}%`, color: COLORS.blueHex, bg: COLORS.blueBg },
  ];

  // Draw stat cards - RTL order: stats[0] on right, stats[3] on left
  for (let i = 0; i < stats.length; i++) {
    const x = pageWidth - margin - cardWidth * (i + 1) - 3 * i;
    drawStatCard(doc, x, y, cardWidth, cardHeight, stats[i]);
  }
  y += cardHeight + 8;

  // ---- RESULTS TABLE ----
  doc.setFontSize(12);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u062C\u062F\u0648\u0644 \u0627\u0644\u0646\u062A\u0627\u0626\u062C \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A'), pageWidth / 2, y, { align: 'center' }); // جدول النتائج التفصيلي
  y += 5;

  // Table data
  const head = [
    [ar('#'), ar('\u0627\u0644\u0637\u0627\u0644\u0628'), ar('\u0627\u0644\u062F\u0631\u062C\u0629'), ar('%'), ar('\u0627\u0644\u062A\u0642\u062F\u064A\u0631'), ar('\u0635\u062D\u064A\u062D\u0629'), ar('\u062E\u0627\u0637\u0626\u0629'), ar('\u0628\u062F\u0648\u0646 \u0625\u062C\u0627\u0628\u0629')],
    // #, الطالب, الدرجة, %, التقدير, صحيحة, خاطئة, بدون إجابة
  ];

  const body = sorted.map((r, i) => {
    const p = r.percentage || 0;
    const grade = findGrade(p);
    return [
      `${i + 1}`,
      ar(r.studentName || '\u0628\u062F\u0648\u0646 \u0627\u0633\u0645'), // بدون اسم
      `${r.totalScore}/${r.maxScore}`,
      `${p.toFixed(1)}%`,
      { content: ar(grade.label), styles: { textColor: grade.color, fontStyle: 'bold' } },
      { content: `${r.correctAnswers || 0}`, styles: { textColor: COLORS.greenHex } },
      { content: `${r.wrongAnswers || 0}`, styles: { textColor: COLORS.redHex } },
      { content: `${r.unanswered || 0}`, styles: { textColor: COLORS.grayLightHex } },
    ];
  });

  autoTable(doc, {
    head,
    body,
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'NotoSansArabic',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
      lineColor: COLORS.border,
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: COLORS.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: COLORS.primaryBg,
    },
    columnStyles: {
      0: { cellWidth: 12 },  // #
      1: { cellWidth: 'auto', halign: 'right' },  // Student name (RTL)
      2: { cellWidth: 22 },  // Score
      3: { cellWidth: 18 },  // %
      4: { cellWidth: 25 },  // Grade
      5: { cellWidth: 16 },  // Correct
      6: { cellWidth: 16 },  // Wrong
      7: { cellWidth: 22 },  // Unanswered
    },
    didDrawCell: (hookData) => {
      // Add page footer on each page
    },
  });

  // Get position after table
  const finalY = (doc as unknown as Record<string, number>).lastAutoTable?.finalY || y + 50;

  // ---- SUMMARY TABLE ----
  // Check if we need a new page
  const summaryStartY = finalY + 15;
  if (summaryStartY > 240) {
    doc.addPage();
    drawPageFooter(doc, schoolName, 2, 2);
  }

  const currentY = summaryStartY > 240 ? 20 : summaryStartY;

  // Separator line
  doc.setDrawColor(...COLORS.grayLight);
  doc.setLineWidth(0.3);
  doc.line(margin, currentY - 5, pageWidth - margin, currentY - 5);

  // Summary title
  doc.setFontSize(12);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u0645\u0644\u062E\u0635 \u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A'), pageWidth / 2, currentY, { align: 'center' }); // ملخص الإحصائيات

  const summaryHead = [
    [ar('\u0627\u0644\u0628\u064A\u0627\u0646'), ar('\u0627\u0644\u0642\u064A\u0645\u0629')], // البيان, القيمة
  ];

  // Build summary rows using grading scale
  const summaryGradeRows = gradingScale.map((g) => {
    const count = percentages.filter((p) => findGrade(p).label === g.label).length;
    return [
      ar(g.label),
      { content: `${count} (${total > 0 ? ((count / total) * 100).toFixed(1) : 0}%)`, styles: { textColor: g.color } },
    ];
  });

  const summaryBody = [
    [ar('\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0637\u0644\u0627\u0628'), `${total}`], // إجمالي الطلاب
    [ar('\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u062F\u0631\u062C\u0627\u062A'), `${avg.toFixed(1)}%`], // متوسط الدرجات
    [ar('\u0623\u0639\u0644\u0649 \u062F\u0631\u062C\u0629'), `${highest.toFixed(1)}%`], // أعلى درجة
    [ar('\u0623\u062F\u0646\u0649 \u062F\u0631\u062C\u0629'), `${lowest.toFixed(1)}%`], // أدنى درجة
    [
      ar('\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u062C\u0627\u062D'), // نسبة النجاح
      { content: `${passRate.toFixed(1)}%`, styles: { textColor: passRate >= 50 ? COLORS.greenHex : COLORS.redHex, fontStyle: 'bold' } },
    ],
    ...summaryGradeRows,
  ];

  autoTable(doc, {
    head: summaryHead,
    body: summaryBody,
    startY: currentY + 3,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'NotoSansArabic',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
      lineColor: COLORS.border,
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: COLORS.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: COLORS.primaryBg,
    },
    columnStyles: {
      0: { halign: 'right', cellWidth: 'auto' },
      1: { cellWidth: 40, fontStyle: 'bold' },
    },
  });

  // Add page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageFooter(doc, schoolName, p, totalPages);
  }

  return Buffer.from(doc.output('arraybuffer'));
}

// ==================== ANALYSIS PDF ====================

export interface AnalysisPDFData {
  schoolName: string;
  examTitle?: string;
  date: string;
  stats: {
    average: number;
    totalStudents: number;
    excellent: number;
    veryGood?: number;
    good: number;
    fair: number;
    poor: number;
  };
  recommendations: string[];
}

export async function createAnalysisPDF(data: AnalysisPDFData): Promise<Buffer> {
  const doc = createDoc();
  const { schoolName, examTitle, date, stats, recommendations } = data;
  const { average, totalStudents, excellent, good, fair, poor } = stats;
  const total = totalStudents;

  // Load unified grading scale
  const gradingScale = await getGradingScale();
  const passThreshold = gradingScale.find(g => !g.passMark)?.minScore ?? 60;
  const passRate = total > 0 ? ((excellent + good + fair) / total) * 100 : 0;

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // ---- HEADER ----
  let y = 15;

  doc.setFontSize(18);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text(ar(schoolName), pageWidth / 2, y, { align: 'center' });
  y += 8;

  doc.setFontSize(11);
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u062A\u0642\u0631\u064A\u0631 \u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0641\u062C\u0648\u0627\u062A - Exam Forge'), pageWidth / 2, y, { align: 'center' }); // تقرير تحليل الفجوات
  y += 6;

  if (examTitle) {
    doc.setFontSize(12);
    doc.setFont('NotoSansArabic', 'bold');
    doc.setTextColor(...COLORS.primary);
    doc.text(ar(examTitle), pageWidth / 2, y, { align: 'center' });
    y += 6;
  }

  doc.setFontSize(9);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.grayLight);
  doc.text(ar(`\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${date}`), pageWidth / 2, y, { align: 'center' }); // تاريخ التقرير
  y += 3;

  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // ---- STATS CARDS ----
  const cardWidth = (contentWidth - 9) / 4;
  const cardHeight = 16;
  const cards = [
    { label: '\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0623\u062F\u0627\u0621', value: `${average.toFixed(1)}%`, color: COLORS.primaryHex, bg: COLORS.primaryBg },
    { label: '\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0637\u0644\u0627\u0628', value: `${total}`, color: COLORS.grayHex, bg: COLORS.grayBg },
    { label: '\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u062C\u0627\u062D', value: `${passRate.toFixed(1)}%`, color: COLORS.greenHex, bg: COLORS.greenBg },
    { label: '\u0636\u0639\u064A\u0641', value: `${poor}`, color: COLORS.redHex, bg: COLORS.redBg },
  ];

  for (let i = 0; i < cards.length; i++) {
    const x = pageWidth - margin - cardWidth * (i + 1) - 3 * i;
    drawStatCard(doc, x, y, cardWidth, cardHeight, cards[i]);
  }
  y += cardHeight + 10;

  // ---- GRADE DISTRIBUTION TABLE ----
  doc.setFontSize(13);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u062A\u0642\u062F\u064A\u0631\u0627\u062A'), pageWidth / 2, y, { align: 'center' }); // توزيع التقديرات
  y += 5;

  const distHead = [
    [ar('\u0627\u0644\u062A\u0642\u062F\u064A\u0631'), ar('\u0627\u0644\u0639\u062F\u062F'), ar('\u0627\u0644\u0646\u0633\u0628\u0629'), ar('\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0623\u062F\u0627\u0621')],
    // التقدير, العدد, النسبة, مستوى الأداء
  ];

  const gradeDist = [
    { label: `${gradingScale[0]?.label || '\u0645\u0645\u062A\u0627\u0632'} (90%+)`, count: excellent, color: gradingScale[0]?.color || COLORS.greenHex, bg: COLORS.greenBg },
    { label: `${gradingScale[1]?.label || '\u062C\u064A\u062F \u062C\u062F\u0627\u064B'} (80-89%)`, count: good, color: gradingScale[1]?.color || COLORS.blueHex, bg: COLORS.blueBg },
    { label: `${gradingScale[2]?.label || '\u062C\u064A\u062F'} (70-79%)`, count: fair, color: gradingScale[2]?.color || COLORS.yellowHex, bg: COLORS.yellowBg },
    { label: `${gradingScale[3]?.label || '\u0645\u0642\u0628\u0648\u0644'} (60-69%)`, count: 0, color: gradingScale[3]?.color || COLORS.orangeHex, bg: COLORS.orangeBg },
    { label: `${gradingScale[4]?.label || '\u0636\u0639\u064A\u0641'} (<60%)`, count: poor, color: gradingScale[4]?.color || COLORS.redHex, bg: COLORS.redBg },
  ];

  const distBody = gradeDist.map((g) => {
    const pct = total > 0 ? ((g.count / total) * 100).toFixed(1) : '0.0';
    let level = '\u0644\u0627 \u064A\u0648\u062C\u062F'; // لا يوجد
    if (g.count > 0 && total > 0) {
      const ratio = g.count / total;
      if (ratio > 0.5) level = '\u0645\u0645\u062A\u0627\u0632'; // ممتاز
      else if (ratio > 0.25) level = '\u062C\u064A\u062F'; // جيد
      else level = '\u064A\u062D\u062A\u0627\u062C \u062A\u062D\u0633\u064A\u0646'; // يحتاج تحسين
    }
    return [
      { content: ar(g.label), styles: { fillColor: g.bg, textColor: g.color, fontStyle: 'bold', halign: 'right' } },
      { content: `${g.count}`, styles: { fillColor: g.bg, fontStyle: 'bold' } },
      { content: `${pct}%`, styles: { fillColor: g.bg, textColor: g.color, fontStyle: 'bold' } },
      { content: ar(level), styles: { fillColor: g.bg } },
    ];
  });

  autoTable(doc, {
    head: distHead,
    body: distBody,
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'NotoSansArabic',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
      lineColor: COLORS.border,
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: COLORS.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'right', cellWidth: 50 },
      1: { cellWidth: 25 },
      2: { cellWidth: 25 },
      3: { cellWidth: 40 },
    },
  });

  const afterDistY = (doc as unknown as Record<string, number>).lastAutoTable?.finalY || y + 40;

  // ---- STATISTICS TABLE ----
  let statsY = afterDistY + 10;
  if (statsY > 220) {
    doc.addPage();
    statsY = 20;
  }

  doc.setFontSize(13);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.gray);
  doc.text(ar('\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A\u0629'), pageWidth / 2, statsY, { align: 'center' }); // الإحصائيات التفصيلية
  statsY += 5;

  const statsHead = [
    [ar('\u0627\u0644\u0645\u0624\u0634\u0631'), ar('\u0627\u0644\u0642\u064A\u0645\u0629')], // المؤشر, القيمة
  ];

  const statsBody = [
    [ar('\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0623\u062F\u0627\u0621 \u0627\u0644\u0639\u0627\u0645'), `${average.toFixed(1)}%`], // متوسط الأداء العام
    [ar('\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0637\u0644\u0627\u0628'), `${total}`], // إجمالي الطلاب
    [
      ar('\u0646\u0633\u0628\u0629 \u0627\u0644\u0646\u062C\u0627\u062D'), // نسبة النجاح
      { content: `${passRate.toFixed(1)}%`, styles: { textColor: passRate >= 50 ? COLORS.greenHex : COLORS.redHex, fontStyle: 'bold' } },
    ],
    [ar('\u0639\u062F\u062F \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0645\u062A\u0627\u0632\u064A\u0646'), `${excellent}`], // عدد الطلاب الممتازين
    [
      ar('\u0639\u062F\u062F \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0636\u0639\u0641\u0627\u0621'), // عدد الطلاب الضعفاء
      { content: `${poor}`, styles: { textColor: COLORS.redHex, fontStyle: 'bold' } },
    ],
  ];

  autoTable(doc, {
    head: statsHead,
    body: statsBody,
    startY: statsY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'NotoSansArabic',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
      lineColor: COLORS.border,
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: COLORS.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: COLORS.primaryBg,
    },
    columnStyles: {
      0: { halign: 'right' },
      1: { cellWidth: 40, fontStyle: 'bold' },
    },
  });

  const afterStatsY = (doc as unknown as Record<string, number>).lastAutoTable?.finalY || statsY + 40;

  // ---- RECOMMENDATIONS ----
  let recY = afterStatsY + 10;
  if (recY > 220) {
    doc.addPage();
    recY = 20;
  }

  doc.setFontSize(13);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...COLORS.amberText);
  doc.text(ar('\u0627\u0644\u062A\u0648\u0635\u064A\u0627\u062A'), pageWidth / 2, recY, { align: 'center' }); // التوصيات
  recY += 5;

  const recHead = [[ar('#'), ar('\u0627\u0644\u062A\u0648\u0635\u064A\u0629')]]; // #, التوصية
  const recBody = recommendations.map((rec, i) => [
    `${i + 1}`,
    { content: ar(rec), styles: { halign: 'right' } },
  ]);

  autoTable(doc, {
    head: recHead,
    body: recBody,
    startY: recY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'NotoSansArabic',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
      lineColor: COLORS.amberText,
      lineWidth: 0.3,
      textColor: COLORS.amberText,
    },
    headStyles: {
      fillColor: COLORS.amberText,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: COLORS.amberBg,
    },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { halign: 'right' },
    },
  });

  // Add page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageFooter(doc, schoolName, p, totalPages);
  }

  return Buffer.from(doc.output('arraybuffer'));
}

// ==================== EXAM PAPER PDF ====================

export interface ExamQuestion {
  questionText: string;
  type: string;
  choices?: string;
  correctAnswer?: string;
}

export interface ExamModelData {
  name: string;
  code?: string;
  studentName?: string;
  seatNumber?: string;
  questions: ExamQuestion[];
}

export interface ExamPaperPDFData {
  schoolName: string;
  examTitle: string;
  subject?: string;
  grade?: string;
  date: string;
  models: ExamModelData[];
}

export async function createExamPaperPDF(data: ExamPaperPDFData): Promise<Buffer> {
  const doc = createDoc();
  const { schoolName, examTitle, subject, grade, date, models } = data;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  for (let m = 0; m < models.length; m++) {
    if (m > 0) doc.addPage();

    const model = models[m];
    const tfQs = model.questions.filter((q) => q.type === 'true_false');
    const mcQs = model.questions.filter((q) => q.type === 'multiple_choice');
    const essayQs = model.questions.filter((q) => q.type === 'essay');

    let y = 12;

    // Ministry header
    doc.setFontSize(10);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.gray);
    doc.text(ar('\u0627\u0644\u062C\u0645\u0647\u0648\u0631\u064A\u0629 \u0627\u0644\u064A\u0645\u0646\u064A\u0629 - \u0648\u0632\u0627\u0631\u0629 \u0627\u0644\u062A\u0631\u0628\u064A\u0629 \u0648\u0627\u0644\u062A\u0639\u0644\u064A\u0645'), pageWidth / 2, y, { align: 'center' }); // الجمهورية اليمنية
    y += 7;

    // School & exam title
    doc.setFontSize(16);
    doc.setFont('NotoSansArabic', 'bold');
    doc.setTextColor(30, 64, 175); // #1e40af
    doc.text(ar(schoolName), pageWidth / 2, y, { align: 'center' });
    y += 7;

    doc.setFontSize(14);
    doc.text(ar(examTitle), pageWidth / 2, y, { align: 'center' });
    y += 7;

    // Student info boxes
    doc.setDrawColor(30, 64, 175);
    doc.setLineWidth(0.5);

    const infoFields = [
      ar(`\u0627\u0644\u0627\u0633\u0645: ${model.studentName || '.................'}`), // الاسم
      ar(`\u0627\u0644\u0635\u0641: ${grade || '..........'}`), // الصف
      ar(`\u0627\u0644\u0645\u0627\u062F\u0629: ${subject || '..........'}`), // المادة
    ];

    const infoFields2 = [
      ar(`\u0631\u0642\u0645 \u0627\u0644\u062C\u0644\u0648\u0633: ${model.seatNumber || '......'}`), // رقم الجلوس
      ar(`\u0627\u0644\u0646\u0645\u0648\u0630\u062C: ${model.name || model.code || ''}`), // النموذج
      ar(`\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${date}`), // التاريخ
    ];

    // Draw info as bordered text
    const boxY1 = y;
    const boxH1 = 8;
    const thirdW = (pageWidth - margin * 2) / 3;

    doc.setFontSize(9);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.gray);
    for (let i = 0; i < 3; i++) {
      const bx = margin + thirdW * i;
      doc.rect(bx, boxY1, thirdW, boxH1);
      doc.text(infoFields[i], bx + thirdW / 2, boxY1 + boxH1 / 2 + 1, { align: 'center' });
    }
    y += boxH1 + 2;

    for (let i = 0; i < 3; i++) {
      const bx = margin + thirdW * i;
      doc.rect(bx, y, thirdW, boxH1);
      doc.text(infoFields2[i], bx + thirdW / 2, y + boxH1 / 2 + 1, { align: 'center' });
    }
    y += boxH1 + 5;

    // Instructions
    doc.setFontSize(10);
    doc.setFont('NotoSansArabic', 'bold');
    doc.setTextColor(30, 64, 175);
    doc.text(ar('\u062A\u0639\u0644\u064A\u0645\u0627\u062A \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631:'), pageWidth / 2, y, { align: 'center' }); // تعليمات الاختبار
    y += 5;

    doc.setFontSize(8);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.gray);
    doc.text(ar('- \u0627\u0642\u0631\u0623 \u0643\u0644 \u0633\u0624\u0627\u0644 \u0628\u0639\u0646\u0627\u064A\u0629 \u0642\u0628\u0644 \u0627\u0644\u0625\u062C\u0627\u0628\u0629'), pageWidth - margin - 5, y, { align: 'right' }); // اقرأ كل سؤال بعناية
    y += 4;
    doc.text(ar('- \u0627\u062E\u062A\u0631 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629 \u0644\u0643\u0644 \u0633\u0624\u0627\u0644'), pageWidth - margin - 5, y, { align: 'right' }); // اختر الإجابة الصحيحة
    y += 5;

    // Separator line
    doc.setDrawColor(30, 64, 175);
    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    // True/False section
    if (tfQs.length > 0) {
      doc.setFillColor(8, 145, 178); // #0891b2
      doc.roundedRect(margin, y, pageWidth - margin * 2, 7, 2, 2, 'F');
      doc.setFontSize(11);
      doc.setFont('NotoSansArabic', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(ar(`\u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u0623\u0648\u0644: \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u062D \u0648\u0627\u0644\u062E\u0637\u0623 (${tfQs.length} \u0623\u0633\u0626\u0644\u0629)`), pageWidth / 2, y + 5, { align: 'center' });
      y += 10;

      doc.setTextColor(...COLORS.gray);
      for (let i = 0; i < tfQs.length; i++) {
        const q = tfQs[i];
        doc.setFontSize(9);
        doc.setFont('NotoSansArabic', 'bold');
        doc.setTextColor(30, 64, 175);
        doc.text(`${i + 1}.`, pageWidth - margin - 2, y, { align: 'right' });

        doc.setFont('NotoSansArabic', 'normal');
        doc.setTextColor(...COLORS.gray);
        const qText = ar(q.questionText);
        doc.text(qText, pageWidth - margin - 10, y, { align: 'right', maxWidth: contentWidth - 40 });

        doc.setFontSize(8);
        doc.setTextColor(...COLORS.grayLight);
        doc.text('( ) \u0635\u062D    ( ) \u062E\u0637\u0623', margin + 2, y, { align: 'left' }); // صح / خطأ

        y += 6;
      }
      y += 4;
    }

    // Multiple choice section
    if (mcQs.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }

      doc.setFillColor(124, 58, 237); // #7c3aed
      doc.roundedRect(margin, y, pageWidth - margin * 2, 7, 2, 2, 'F');
      doc.setFontSize(11);
      doc.setFont('NotoSansArabic', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(ar(`\u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062B\u0627\u0646\u064A: \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0646 \u0645\u062A\u0639\u062F\u062F (${mcQs.length} \u0623\u0633\u0626\u0644\u0629)`), pageWidth / 2, y + 5, { align: 'center' });
      y += 10;

      const choiceLabels = ['\u0623', '\u0628', '\u062C', '\u062F', '\u0647\u0640']; // أ ب ج د هـ

      for (let i = 0; i < mcQs.length; i++) {
        if (y > 260) { doc.addPage(); y = 20; }

        const q = mcQs[i];
        let choices: string[] = [];
        try {
          choices = typeof q.choices === 'string' ? JSON.parse(q.choices) : (q.choices || []);
        } catch {
          choices = [];
        }

        // Question number and text
        doc.setFontSize(9);
        doc.setFont('NotoSansArabic', 'bold');
        doc.setTextColor(30, 64, 175);
        doc.text(`${tfQs.length + i + 1}.`, pageWidth - margin - 2, y, { align: 'right' });

        doc.setFont('NotoSansArabic', 'normal');
        doc.setTextColor(...COLORS.gray);
        doc.text(ar(q.questionText), pageWidth - margin - 10, y, { align: 'right', maxWidth: contentWidth - 30 });
        y += 5;

        // Choices
        const choicesText = choices
          .map((c, ci) => `(${choiceLabels[ci] || ci + 1}) ${c}`)
          .join('    ');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.grayLight);
        doc.text(ar(choicesText), pageWidth - margin - 10, y, { align: 'right', maxWidth: contentWidth - 20 });
        y += 7;
      }
      y += 4;
    }

    // Essay section
    if (essayQs.length > 0) {
      if (y > 230) { doc.addPage(); y = 20; }

      doc.setFillColor(5, 150, 105); // #059669
      doc.roundedRect(margin, y, pageWidth - margin * 2, 7, 2, 2, 'F');
      doc.setFontSize(11);
      doc.setFont('NotoSansArabic', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(ar(`\u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062B\u0627\u0644\u062B: \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0642\u0627\u0644\u064A\u0629 (${essayQs.length} \u0623\u0633\u0626\u0644\u0629)`), pageWidth / 2, y + 5, { align: 'center' });
      y += 10;

      for (let i = 0; i < essayQs.length; i++) {
        if (y > 220) { doc.addPage(); y = 20; }

        const q = essayQs[i];
        doc.setFontSize(9);
        doc.setFont('NotoSansArabic', 'bold');
        doc.setTextColor(30, 64, 175);
        doc.text(`${tfQs.length + mcQs.length + i + 1}.`, pageWidth - margin - 2, y, { align: 'right' });

        doc.setFont('NotoSansArabic', 'normal');
        doc.setTextColor(...COLORS.gray);
        doc.text(ar(q.questionText), pageWidth - margin - 10, y, { align: 'right', maxWidth: contentWidth - 30 });
        y += 7;

        // Answer lines
        doc.setDrawColor(...COLORS.grayLight);
        doc.setLineWidth(0.2);
        for (let l = 0; l < 5; l++) {
          if (y + 10 > 280) { doc.addPage(); y = 20; }
          doc.line(margin + 15, y + 8, pageWidth - margin - 5, y + 8);
          y += 8;
        }
        y += 4;
      }
    }

    // Model footer
    doc.setDrawColor(...COLORS.grayLight);
    doc.setLineWidth(0.3);
    if (y + 15 < 280) {
      doc.line(margin, y + 5, pageWidth - margin, y + 5);
      doc.setFontSize(8);
      doc.setFont('NotoSansArabic', 'normal');
      doc.setTextColor(...COLORS.grayLight);
      doc.text(ar(`\u0627\u0646\u062A\u0647\u062A \u0648\u0631\u0642\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 - ${schoolName} - ${examTitle}`), pageWidth / 2, y + 10, { align: 'center' }); // انتهت ورقة الأسئلة
    }
  }

  return Buffer.from(doc.output('arraybuffer'));
}

// ==================== HELPER FUNCTIONS ====================

function drawStatCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  stat: { label: string; value: string; color: string; bg: string },
) {
  // Background
  doc.setFillColor(stat.bg);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');

  // Border
  doc.setDrawColor(stat.color);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 2, 2, 'S');

  // Value
  doc.setFontSize(14);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(stat.color);
  doc.text(stat.value, x + w / 2, y + h / 2, { align: 'center' });

  // Label
  doc.setFontSize(7);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.grayLight);
  doc.text(ar(stat.label), x + w / 2, y + h - 3, { align: 'center' });
}

function drawPageFooter(doc: jsPDF, schoolName: string, currentPage: number, totalPages: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFontSize(8);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.grayLight);

  // Separator line
  doc.setDrawColor(...COLORS.grayLight);
  doc.setLineWidth(0.2);
  doc.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

  // Footer text
  doc.text(ar(schoolName), pageWidth - 15, pageHeight - 10, { align: 'right' });
  doc.text(`${currentPage} / ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
  doc.text('Exam Forge', 15, pageHeight - 10, { align: 'left' });
}
