import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import fs from 'fs';
import path from 'path';

// ==================== FONT SETUP ====================

const FONT_DIR = path.join(process.cwd(), 'public', 'fonts');

let _cachedFonts: { data: string; family: string; style: string }[] | null = null;

function loadFonts() {
  if (_cachedFonts) return _cachedFonts;

  const regularPath = path.join(FONT_DIR, 'NotoSansArabic-Regular.ttf');
  const boldPath = path.join(FONT_DIR, 'NotoSansArabic-Bold.ttf');

  const regular = fs.readFileSync(regularPath);
  const bold = fs.existsSync(boldPath) ? fs.readFileSync(boldPath) : regular;

  _cachedFonts = [
    { data: regular.toString('base64'), family: 'NotoSansArabic', style: 'normal' },
    { data: bold.toString('base64'), family: 'NotoSansArabic', style: 'bold' },
  ];

  return _cachedFonts;
}

function createDoc(): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const fonts = loadFonts();
  for (const font of fonts) {
    doc.addFileToVFS(`${font.family}-${font.style}.ttf`, font.data);
    doc.addFont(`${font.family}-${font.style}.ttf`, font.family, font.style);
  }
  doc.setFont('NotoSansArabic', 'normal');
  return doc;
}

// Arabic reshaper
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { convertArabic } = require('arabic-reshaper');

function reshape(text: string): string {
  if (!text) return text;
  return convertArabic(text);
}

function rtl(text: string): string {
  if (!text) return text;
  return text.split(' ').reverse().join(' ');
}

function ar(text: string): string {
  return rtl(reshape(text));
}

// ==================== COLORS ====================

const COLORS = {
  primary: [79, 70, 229] as [number, number, number],
  primaryHex: '#4f46e5',
  primaryLight: '#eef2ff',
  gray: [55, 65, 81] as [number, number, number],
  grayLight: [156, 163, 175] as [number, number, number],
  green: [22, 163, 74] as [number, number, number],
  greenHex: '#16a34a',
  amberHex: '#ca8a04',
  redHex: '#dc2626',
  border: '#e5e7eb',
  white: '#ffffff',
};

// ==================== PDF GENERATION ====================

interface SubjectEntry {
  subject: string;
  score: number;
  maxScore: number;
  gradeLabel: string;
}

interface CertificatePDFData {
  studentName: string;
  studentId?: string | null;
  type: string;
  academicYear?: string | null;
  grade?: string | null;
  semester?: string | null;
  subjects?: string | null;
  schoolName: string;
  issueDate?: string | null;
  certificateNumber?: string | null;
  notes?: string | null;
  templateConfig?: Record<string, unknown>;
}

function getTypeLabel(type: string): string {
  switch (type) {
    case 'appreciation': return 'شهادة تقدير';
    case 'excellence': return 'شهادة تفوق';
    case 'transfer': return 'شهادة انتقال';
    case 'graduation': return 'شهادة تخرج';
    case 'transcript': return 'كشف درجات';
    default: return 'شهادة';
  }
}

function getTypeBodyText(type: string): string {
  switch (type) {
    case 'appreciation': return 'قد أظهر اجتهاداً وتفوقاً في الدراسة ويستحق الشكر والتقدير';
    case 'excellence': return 'قد حصل على المركز الأول في الصف ويستحق شهادة التفوق والتقدير';
    case 'transfer': return 'قد أنهى متطلبات الصف الدراسي بنجاح ويسمح بنقله إلى الصف التالي';
    case 'graduation': return 'قد أتم بنجاح متطلبات المرحلة الدراسية ويستحق شهادة التخرج';
    case 'transcript': return 'فيما يلي كشف درجاته/ا للعام الدراسي المحدد';
    default: return 'يستحق هذه الشهادة تقديراً لجهوده المبذولة';
  }
}

function generateCertificatePDF(data: CertificatePDFData): Buffer {
  const doc = createDoc();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;

  const config = data.templateConfig || {};
  const headerColor = (config.headerColor as string) || COLORS.primaryHex;
  const borderStyle = (config.borderStyle as string) || 'solid';
  const showStamp = config.showStamp !== false;
  const showDate = config.showDate !== false;
  const watermark = config.watermark as string | undefined;

  // Parse hex color to RGB
  const hexToRgb = (hex: string): [number, number, number] => {
    const c = hex.replace('#', '');
    return [
      parseInt(c.substring(0, 2), 16),
      parseInt(c.substring(2, 4), 16),
      parseInt(c.substring(4, 6), 16),
    ];
  };

  const hdrRgb = hexToRgb(headerColor);
  const typeLabel = getTypeLabel(data.type);
  const typeBody = getTypeBodyText(data.type);

  // Outer decorative border
  doc.setDrawColor(...hdrRgb);
  doc.setLineWidth(borderStyle === 'double' ? 1.5 : 1);
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);
  if (borderStyle === 'double') {
    doc.setLineWidth(0.5);
    doc.rect(11, 11, pageWidth - 22, pageHeight - 22);
  }

  // Corner decorations
  const cornerSize = 12;
  doc.setLineWidth(0.8);
  doc.line(8, 8, 8 + cornerSize, 8);
  doc.line(8, 8, 8, 8 + cornerSize);
  doc.line(pageWidth - 8, 8, pageWidth - 8 - cornerSize, 8);
  doc.line(pageWidth - 8, 8, pageWidth - 8, 8 + cornerSize);
  doc.line(8, pageHeight - 8, 8 + cornerSize, pageHeight - 8);
  doc.line(8, pageHeight - 8, 8, pageHeight - 8 - cornerSize);
  doc.line(pageWidth - 8, pageHeight - 8, pageWidth - 8 - cornerSize, pageHeight - 8);
  doc.line(pageWidth - 8, pageHeight - 8, pageWidth - 8, pageHeight - 8 - cornerSize);

  // Watermark
  if (watermark) {
    doc.setFontSize(60);
    doc.setFont('NotoSansArabic', 'bold');
    const r = Math.min(255, hdrRgb[0] + 180);
    const g = Math.min(255, hdrRgb[1] + 180);
    const b = Math.min(255, hdrRgb[2] + 180);
    doc.setTextColor(r, g, b);
    doc.text(ar(watermark), pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
  }

  let y = 25;

  // Header background
  doc.setFillColor(...hdrRgb);
  doc.roundedRect(margin, y, contentWidth, 35, 3, 3, 'F');

  // Ministry header
  doc.setFontSize(9);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(255, 255, 255);
  doc.text(ar('الجمهورية اليمنية - وزارة التربية والتعليم'), pageWidth / 2, y + 8, { align: 'center' });

  // School name
  doc.setFontSize(16);
  doc.setFont('NotoSansArabic', 'bold');
  doc.text(ar(data.schoolName || 'مدرسة النور'), pageWidth / 2, y + 18, { align: 'center' });

  // Certificate type
  doc.setFontSize(12);
  doc.text(ar(typeLabel), pageWidth / 2, y + 28, { align: 'center' });

  y += 42;

  // Bismillah
  doc.setFontSize(14);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...hdrRgb);
  doc.text(ar('بسم الله الرحمن الرحيم'), pageWidth / 2, y, { align: 'center' });
  y += 10;

  // Decorative line
  doc.setDrawColor(...hdrRgb);
  doc.setLineWidth(0.5);
  doc.line(margin + 30, y, pageWidth - margin - 30, y);
  y += 10;

  // Body text
  doc.setFontSize(13);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.gray);
  doc.text(ar(typeBody), pageWidth / 2, y, { align: 'center', maxWidth: contentWidth - 20 });
  y += 12;

  // Student name - prominent
  doc.setFillColor(hdrRgb[0], hdrRgb[1], hdrRgb[2]);
  // Use a light version of the color for background
  const lightR = Math.min(255, hdrRgb[0] + 150);
  const lightG = Math.min(255, hdrRgb[1] + 150);
  const lightB = Math.min(255, hdrRgb[2] + 150);
  doc.setFillColor(lightR, lightG, lightB);
  doc.roundedRect(margin + 20, y - 5, contentWidth - 40, 16, 2, 2, 'F');
  doc.setDrawColor(...hdrRgb);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 20, y - 5, contentWidth - 40, 16, 2, 2, 'S');

  doc.setFontSize(18);
  doc.setFont('NotoSansArabic', 'bold');
  doc.setTextColor(...hdrRgb);
  doc.text(ar(data.studentName), pageWidth / 2, y + 5, { align: 'center' });
  y += 20;

  // Grade and academic year
  if (data.grade || data.academicYear) {
    doc.setFontSize(10);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.grayLight);

    const infoParts: string[] = [];
    if (data.grade) infoParts.push(ar(`الصف: ${data.grade}`));
    if (data.academicYear) infoParts.push(ar(`العام الدراسي: ${data.academicYear}`));
    if (data.semester) infoParts.push(ar(`الفصل: ${data.semester}`));

    doc.text(infoParts.join('    |    '), pageWidth / 2, y, { align: 'center' });
    y += 8;
  }

  // Subjects table (for transcript/graduation)
  const subjects: SubjectEntry[] = (() => {
    if (!data.subjects) return [];
    try {
      const parsed = JSON.parse(data.subjects);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  })();

  if (subjects.length > 0 && (data.type === 'transcript' || data.type === 'graduation')) {
    y += 5;

    const head = [[
      ar('#'), ar('المادة'), ar('الدرجة'), ar('العظمى'), ar('النسبة'), ar('التقدير'),
    ]];

    const body = subjects.map((sub, i) => {
      const pct = sub.maxScore > 0 ? ((sub.score / sub.maxScore) * 100).toFixed(1) : '0';
      return [
        `${i + 1}`,
        ar(sub.subject),
        `${sub.score}`,
        `${sub.maxScore}`,
        `${pct}%`,
        { content: ar(sub.gradeLabel), styles: {
          textColor: sub.gradeLabel === 'ممتاز' ? COLORS.greenHex :
                     sub.gradeLabel === 'جيد جداً' ? COLORS.primaryHex :
                     sub.gradeLabel === 'جيد' ? COLORS.amberHex : COLORS.redHex,
          fontStyle: 'bold',
        }},
      ];
    });

    // Total row
    const totalScore = subjects.reduce((s, sub) => s + sub.score, 0);
    const totalMax = subjects.reduce((s, sub) => s + sub.maxScore, 0);
    const totalPct = totalMax > 0 ? ((totalScore / totalMax) * 100).toFixed(1) : '0';
    body.push([
      '', ar('المجموع'), `${totalScore}`, `${totalMax}`, `${totalPct}%`,
      { content: '', styles: { textColor: '#000000', fontStyle: 'normal' } },
    ]);

    autoTable(doc, {
      head,
      body: body as any,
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
        fillColor: hdrRgb,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      alternateRowStyles: {
        fillColor: COLORS.primaryLight,
      },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 'auto', halign: 'right' },
        2: { cellWidth: 22 },
        3: { cellWidth: 22 },
        4: { cellWidth: 22 },
        5: { cellWidth: 25 },
      },
    });

    const finalY = (doc as unknown as Record<string, { finalY: number }>).lastAutoTable?.finalY || y + 50;
    y = finalY + 10;
  }

  // Notes
  if (data.notes) {
    doc.setFontSize(9);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.grayLight);
    doc.text(ar(`ملاحظات: ${data.notes}`), pageWidth - margin, y, { align: 'right', maxWidth: contentWidth });
    y += 8;
  }

  // Certificate number
  if (data.certificateNumber) {
    doc.setFontSize(8);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.grayLight);
    doc.text(ar(`رقم الشهادة: ${data.certificateNumber}`), pageWidth - margin, y, { align: 'right' });
    y += 6;
  }

  // Date
  if (showDate) {
    const dateStr = data.issueDate || new Date().toISOString().split('T')[0];
    doc.setFontSize(9);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.grayLight);
    doc.text(ar(`تاريخ الإصدار: ${dateStr}`), margin, y, { align: 'left' });
  }

  // Stamp and signature area
  if (showStamp) {
    const stampY = pageHeight - 45;

    // Stamp circle
    doc.setDrawColor(...hdrRgb);
    doc.setLineWidth(0.5);
    // Draw dashed circle manually
    doc.setLineDashPattern([2, 2], 0);
    doc.circle(margin + 25, stampY, 15);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(7);
    doc.setFont('NotoSansArabic', 'normal');
    doc.setTextColor(...COLORS.grayLight);
    doc.text(ar('ختم المدرسة'), margin + 25, stampY + 1, { align: 'center' });

    // Signature line
    doc.setDrawColor(...COLORS.grayLight);
    doc.setLineWidth(0.3);
    doc.line(pageWidth - margin - 60, stampY + 15, pageWidth - margin, stampY + 15);
    doc.text(ar('توقيع المدير'), pageWidth - margin - 30, stampY + 20, { align: 'center' });
  }

  // Footer
  doc.setFontSize(7);
  doc.setFont('NotoSansArabic', 'normal');
  doc.setTextColor(...COLORS.grayLight);
  doc.text('Exam Forge', pageWidth / 2, pageHeight - 12, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
}

// ==================== API HANDLER ====================

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  try {
    if (!body.studentName) {
      return NextResponse.json({ error: 'اسم الطالب مطلوب' }, { status: 400 });
    }

    // Fetch template config if templateId provided
    let templateConfig: Record<string, unknown> = {};
    if (body.templateId) {
      const template = await db.certificateTemplate.findUnique({ where: { id: body.templateId } });
      if (template) {
        try {
          templateConfig = JSON.parse(template.config);
        } catch { /* ignore */ }
      }
    }

    // Get school name from settings
    let schoolName = body.schoolName || 'مدرسة النور';
    try {
      const setting = await db.schoolSettings.findUnique({ where: { key: 'school_name' } });
      if (setting?.value) schoolName = setting.value;
    } catch { /* ignore */ }

    const pdfData: CertificatePDFData = {
      studentName: body.studentName,
      studentId: body.studentId || null,
      type: body.type || 'other',
      academicYear: body.academicYear || null,
      grade: body.grade || null,
      semester: body.semester || null,
      subjects: body.subjects || null,
      schoolName,
      issueDate: body.issueDate || null,
      certificateNumber: body.certificateNumber || null,
      notes: body.notes || null,
      templateConfig,
    };

    const pdfBuffer = generateCertificatePDF(pdfData);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="certificate-${body.studentName}.pdf"`,
      },
    });
  } catch (error) {
    console.error('POST /api/certificates/generate-pdf error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء ملف PDF' }, { status: 500 });
  }
}
