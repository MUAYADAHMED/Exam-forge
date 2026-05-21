import { db } from '../src/lib/db';
import bcrypt from 'bcryptjs';

// ══════════════════════════════════════════════════════════════
// Exam Forge - Comprehensive Demo Data Seed
// ══════════════════════════════════════════════════════════════

const GRADES = [
  'الصف السابع',
  'الصف الثامن',
  'الأول الثانوي',
  'الثاني الثانوي',
];

// ─── Yemeni Names ───
const MALE_NAMES = [
  'أحمد محمد علي', 'محمد عبدالله سالم', 'علي حسين أحمد', 'خالد عمر يوسف',
  'ياسر عبدالرحمن حمود', 'عبدالله إبراهيم ناصر', 'فهد سعيد الحداد',
  'طارق محمود الزبيدي', 'ماجد صالح القحطاني', 'سامي هاشم العولقي',
  'يزيد توفيق الشميري', 'بدر ناصر الدبعي', 'حسن عبدالوهاب المطري',
  'وليد أحمد باحارث', 'رائد محمد السقاف', 'عمار فوزي النعمان',
  'معاذ يحيى الحكيمي', 'أنس وليد الأكوع', 'زياد فراس بافقيه',
  'عمر رشيد الكهالي', 'هشام ناصر الشهاري', 'مالك سالم البيضاني',
  'حمزة كمال الخولاني', 'زياد عبدالعزيز المقطري', 'عبدالملك غالب الرعيني',
  'يوسف عادل العبدلي', 'طارق وليد الهمداني', 'أيمن حسام الحيمي',
  'إبراهيم عثمان الشريف', 'نبيل فهد السريحي', 'رشيد محمد الزرقة',
  'وائل صفي الدين الأهدل', 'منصور عبدالفتاح الظاهري', 'صلاح حازم الإرياني',
  'عادل ماجد السقاف', 'كريم طلال الأنسي', 'ثابت محمد العريقي',
  'أمجد فاروق الصومعي', 'مروان سالم باوزير', 'تمام عادل الجنيد',
];

const FEMALE_NAMES = [
  'فاطمة أحمد', 'مريم عبدالله', 'نورة محمد', 'سارة علي',
  'هدى خالد', 'ريم ياسر', 'لمياء عبدالرحمن', 'أمل فهد',
  'منى سعيد', 'هدى هاشم', 'رنا صالح', 'سمر ماجد',
  'ياسمين طارق', 'دانة بدر', 'نوف حسن', 'أروى وليد',
  'لينا زياد', 'هند حمزة', 'غادة عمر', 'رغد أنس',
  'سلمى يوسف', 'آية عادل', 'وفاء نبيل', 'إيمان وائل',
  'ملاك منصور', 'رحمه صلاح', 'بسمة ثابت', 'أمل كريم',
];

const TEACHER_NAMES = [
  'أ. محمد أحمد الشميري', 'أ. عبدالله حسن العولقي', 'أ. خالد سعيد المطري',
  'أ. فاطمة محمد القحطاني', 'أ. علي ياسر البيضاني', 'أ. هند صالح الحداد',
  'أ. عمر فهد الزبيدي', 'أ. منى عبدالرحمن الأكوع', 'أ. سامي ناصر الدبعي',
  'أ. رنا حسام الحكيمي', 'أ. وليد طلال الرعيني', 'أ. سارة إبراهيم السقاف',
  'أ. ياسر عادل الكهالي', 'أ. مريم ماجد الشهاري', 'أ. أنس كمال الخولاني',
  'أ. هدى فاروق الأهدل', 'أ. بدر محمد بافقيه', 'أ. لينا غالب الهمداني',
];

// ─── Helpers ───
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateStudentId(grade: string, section: string, idx: number): string {
  const year = '25';
  const gradeMap: Record<string, string> = {
    'الصف السابع': '07',
    'الصف الثامن': '08',
    'الأول الثانوي': '10',
    'الثاني الثانوي': '11',
  };
  const sectionMap: Record<string, string> = { 'أ': '1', 'ب': '2', 'ج': '3', 'د': '4' };
  const secCode = sectionMap[section] || '1';
  return `${year}${gradeMap[grade] || '00'}${secCode}${String(idx).padStart(3, '0')}`;
}

// ══════════════════════════════════════════════════════════════
// MAIN SEED FUNCTION
// ══════════════════════════════════════════════════════════════
async function seed() {
  console.log('═══════════════════════════════════════════════════');
  console.log('  مسبك الامتحانات - Comprehensive Demo Seed');
  console.log('═══════════════════════════════════════════════════\n');

  // ╔═══════════════════════════════════════════════════════╗
  // ║  1. CLASS SECTIONS                                    ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('📚 [1/10] Creating class sections...');
  const sections: { name: string; grade: string; sectionType?: string; capacity: number }[] = [
    { name: 'أ', grade: 'الصف السابع', capacity: 35 },
    { name: 'ب', grade: 'الصف السابع', capacity: 33 },
    { name: 'ج', grade: 'الصف السابع', capacity: 34 },
    { name: 'أ', grade: 'الصف الثامن', capacity: 30 },
    { name: 'ب', grade: 'الصف الثامن', capacity: 31 },
    { name: 'ج', grade: 'الصف الثامن', capacity: 32 },
    { name: 'أ', grade: 'الأول الثانوي', capacity: 36 },
    { name: 'ب', grade: 'الأول الثانوي', capacity: 34 },
    { name: 'ج', grade: 'الأول الثانوي', capacity: 35 },
    { name: 'أ', grade: 'الثاني الثانوي', sectionType: 'علمي', capacity: 30 },
    { name: 'ب', grade: 'الثاني الثانوي', sectionType: 'علمي', capacity: 28 },
    { name: 'ج', grade: 'الثاني الثانوي', sectionType: 'أدبي', capacity: 32 },
  ];

  const sectionRecords: Map<string, string> = new Map();
  for (const s of sections) {
    const existing = await db.classSection.findFirst({
      where: { grade: s.grade, name: s.name, sectionType: s.sectionType || null }
    });
    if (!existing) {
      const record = await db.classSection.create({ data: s });
      const key = `${s.grade}-${s.name}${s.sectionType ? '-' + s.sectionType : ''}`;
      sectionRecords.set(key, record.id);
      console.log(`  ✅ ${s.grade} / ${s.name}${s.sectionType ? ' (' + s.sectionType + ')' : ''}`);
    } else {
      const key = `${s.grade}-${s.name}${s.sectionType ? '-' + s.sectionType : ''}`;
      sectionRecords.set(key, existing.id);
      console.log(`  ⏭️ ${s.grade} / ${s.name} (exists)`);
    }
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  2. STUDENTS                                          ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n👥 [2/10] Creating students...');
  let totalStudents = 0;

  for (const section of sections) {
    const key = `${section.grade}-${section.name}${section.sectionType ? '-' + section.sectionType : ''}`;
    const sectionId = sectionRecords.get(key)!;
    const count = section.capacity - rand(2, 5);

    for (let i = 0; i < count; i++) {
      const isFemale = Math.random() > 0.5;
      const name = isFemale ? pick(FEMALE_NAMES) : pick(MALE_NAMES);
      const studentId = generateStudentId(section.grade, section.name, i + 1);

      try {
        await db.student.create({
          data: {
            name,
            studentId,
            grade: section.grade,
            classRoom: section.name,
            classSectionId: sectionId,
          },
        });
        totalStudents++;
      } catch {
        // Skip duplicates
      }
    }
    console.log(`  📝 ${section.grade}/${section.name} → ${count} طالب`);
  }
  console.log(`  ✅ الإجمالي: ${totalStudents} طالب`);

  // ╔═══════════════════════════════════════════════════════╗
  // ║  3. TEACHERS                                          ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n👨‍🏫 [3/10] Creating teachers...');
  const teacherData = [
    { name: 'أ. محمد أحمد الشميري', phone: '777123456', email: 'm.ahmed@school.ye', subjectIds: ['الرياضيات'], grades: ['الصف السابع', 'الصف الثامن'] },
    { name: 'أ. عبدالله حسن العولقي', phone: '777234567', email: 'a.hasan@school.ye', subjectIds: ['الرياضيات'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. خالد سعيد المطري', phone: '777345678', email: 'k.saeed@school.ye', subjectIds: ['العلوم'], grades: ['الصف السابع', 'الصف الثامن'] },
    { name: 'أ. فاطمة محمد القحطاني', phone: '777456789', email: 'f.mohammed@school.ye', subjectIds: ['الفيزياء'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. علي ياسر البيضاني', phone: '777567890', email: 'a.yaser@school.ye', subjectIds: ['الكيمياء'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. هند صالح الحداد', phone: '777678901', email: 'h.saleh@school.ye', subjectIds: ['الأحياء'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. عمر فهد الزبيدي', phone: '777789012', email: 'o.fahd@school.ye', subjectIds: ['اللغة العربية'], grades: ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. منى عبدالرحمن الأكوع', phone: '777890123', email: 'm.abdulrahman@school.ye', subjectIds: ['اللغة الإنجليزية'], grades: ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. سامي ناصر الدبعي', phone: '777901234', email: 's.nasser@school.ye', subjectIds: ['القرآن الكريم', 'التربية الإسلامية'], grades: ['الصف السابع', 'الصف الثامن'] },
    { name: 'أ. رنا حسام الحكيمي', phone: '777012345', email: 'r.hussam@school.ye', subjectIds: ['الإيمان', 'الفقه والحديث'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. وليد طلال الرعيني', phone: '777111222', email: 'w.talal@school.ye', subjectIds: ['التاريخ'], grades: ['الصف السابع', 'الصف الثامن', 'الأول الثانوي'] },
    { name: 'أ. سارة إبراهيم السقاف', phone: '777222333', email: 's.ibrahim@school.ye', subjectIds: ['الجغرافيا'], grades: ['الصف السابع', 'الصف الثامن', 'الأول الثانوي'] },
    { name: 'أ. ياسر عادل الكهالي', phone: '777333444', email: 'y.adel@school.ye', subjectIds: ['التربية الوطنية'], grades: ['الصف السابع', 'الصف الثامن'] },
    { name: 'أ. مريم ماجد الشهاري', phone: '777444555', email: 'm.majed@school.ye', subjectIds: ['السيرة النبوية'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
    { name: 'أ. أنس كمال الخولاني', phone: '777555666', email: 'a.kamal@school.ye', subjectIds: ['المجتمع اليمني'], grades: ['الأول الثانوي'] },
    { name: 'أ. هدى فاروق الأهدل', phone: '777666777', email: 'h.farouq@school.ye', subjectIds: ['الكمبيوتر'], grades: ['الأول الثانوي', 'الثاني الثانوي'] },
  ];

  const teacherRecords: string[] = [];
  for (const t of teacherData) {
    const existing = await db.teacher.findFirst({ where: { name: t.name } });
    if (!existing) {
      const record = await db.teacher.create({
        data: {
          name: t.name,
          phone: t.phone,
          email: t.email,
          subjectIds: JSON.stringify(t.subjectIds),
          grades: JSON.stringify(t.grades),
          isActive: true,
        },
      });
      teacherRecords.push(record.id);
      console.log(`  ✅ ${t.name} → ${t.subjectIds.join(', ')}`);
    } else {
      teacherRecords.push(existing.id);
      console.log(`  ⏭️ ${t.name} (exists)`);
    }
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  4. ATTENDANCE (last 30 days)                         ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📋 [4/10] Creating attendance records...');
  let totalAttendance = 0;

  const today = new Date();
  for (let d = 30; d >= 1; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    // Skip Fridays and Saturdays
    if (date.getDay() === 5 || date.getDay() === 6) continue;

    const dateStr = date.toISOString().split('T')[0];

    for (const section of sections) {
      const students = await db.student.findMany({
        where: { grade: section.grade, classRoom: section.name },
        take: 25,
      });

      for (const student of students) {
        const randVal = Math.random();
        let status = 'present';
        if (randVal > 0.92) status = 'absent';
        else if (randVal > 0.87) status = 'late';
        else if (randVal > 0.84) status = 'excused';

        // Only create attendance for ~40% of days to keep DB manageable
        if (Math.random() > 0.4) continue;

        await db.attendance.create({
          data: {
            studentId: student.id,
            studentName: student.name,
            grade: section.grade,
            section: section.name,
            date: dateStr,
            status,
            teacherId: pick(teacherRecords),
          },
        });
        totalAttendance++;
      }
    }
  }
  console.log(`  ✅ ${totalAttendance} سجل حضور تم إنشاؤه`);

  // ╔═══════════════════════════════════════════════════════╗
  // ║  5. STUDENT GRADES (periodic)                         ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📊 [5/10] Creating student grades...');
  let totalGrades = 0;

  const gradeSubjects: Record<string, string[]> = {
    'الصف السابع': ['القرآن الكريم', 'التربية الإسلامية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'التاريخ', 'الجغرافيا', 'التربية الوطنية'],
    'الصف الثامن': ['القرآن الكريم', 'التربية الإسلامية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'التاريخ', 'الجغرافيا', 'التربية الوطنية'],
    'الأول الثانوي': ['القرآن الكريم', 'الإيمان', 'الفقه والحديث', 'السيرة النبوية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'الفيزياء', 'الكيمياء', 'الأحياء', 'التاريخ', 'الجغرافيا', 'المجتمع اليمني', 'الكمبيوتر'],
    'الثاني الثانوي': ['القرآن الكريم', 'الإيمان', 'الفقه والحديث', 'السيرة النبوية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الكمبيوتر'],
  };

  const examTypes = ['شهري', 'واجب', 'نشاط'];
  const semesters = ['النصف الأول', 'النصف الثاني'];

  for (const grade of GRADES) {
    const students = await db.student.findMany({
      where: { grade },
      take: 40,
    });
    const subjects = gradeSubjects[grade] || [];

    for (const student of students) {
      for (const subject of subjects) {
        // 1-2 monthly exams, 1-2 homework, 1 activity per semester
        for (const semester of semesters) {
          // Monthly exam 1
          const score1 = rand(40, 100);
          const maxScore1 = 20;
          const pct1 = Math.round((score1 / maxScore1) * 100);
          let label1 = 'راسب';
          if (pct1 >= 90) label1 = 'ممتاز';
          else if (pct1 >= 80) label1 = 'جيد جداً';
          else if (pct1 >= 70) label1 = 'جيد';
          else if (pct1 >= 60) label1 = 'مقبول';

          await db.studentGrade.create({
            data: {
              studentId: student.id,
              studentName: student.name,
              grade,
              section: student.classRoom,
              subject,
              semester,
              examType: 'شهري 1',
              score: score1,
              maxScore: maxScore1,
              percentage: pct1,
              gradeLabel: label1,
              notes: '',
            },
          });
          totalGrades++;

          // Monthly exam 2
          const score2 = rand(35, 100);
          const pct2 = Math.round((score2 / maxScore1) * 100);
          let label2 = 'راسب';
          if (pct2 >= 90) label2 = 'ممتاز';
          else if (pct2 >= 80) label2 = 'جيد جداً';
          else if (pct2 >= 70) label2 = 'جيد';
          else if (pct2 >= 60) label2 = 'مقبول';

          await db.studentGrade.create({
            data: {
              studentId: student.id,
              studentName: student.name,
              grade,
              section: student.classRoom,
              subject,
              semester,
              examType: 'شهري 2',
              score: score2,
              maxScore: maxScore1,
              percentage: pct2,
              gradeLabel: label2,
              notes: '',
            },
          });
          totalGrades++;

          // Homework
          const hwScore = rand(5, 10);
          await db.studentGrade.create({
            data: {
              studentId: student.id,
              studentName: student.name,
              grade,
              section: student.classRoom,
              subject,
              semester,
              examType: 'واجب',
              score: hwScore,
              maxScore: 10,
              percentage: Math.round((hwScore / 10) * 100),
              gradeLabel: '',
              notes: '',
            },
          });
          totalGrades++;
        }
      }
    }
    console.log(`  📝 ${grade} → تم تسجيل الدرجات`);
  }
  console.log(`  ✅ الإجمالي: ${totalGrades} سجل درجات`);

  // ╔═══════════════════════════════════════════════════════╗
  // ║  6. QUESTION BANKS + QUESTIONS                         ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📖 [6/10] Creating question banks...');

  const sampleBanks = [
    { name: 'رياضيات سابع - نصف أول - شهري1', subject: 'الرياضيات', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'شهري' },
    { name: 'رياضيات سابع - نصف أول - نصفي', subject: 'الرياضيات', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'علوم سابع - نصف أول - نصفي', subject: 'العلوم', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'عربي سابع - نصف أول - شهري2', subject: 'اللغة العربية', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'شهري' },
    { name: 'إنجليزي سابع - نصف أول - نصفي', subject: 'اللغة الإنجليزية', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'تربية إسلامية سابع - نصفي', subject: 'التربية الإسلامية', grade: 'الصف السابع', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'رياضيات ثامن - نصف أول - نصفي', subject: 'الرياضيات', grade: 'الصف الثامن', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'علوم ثامن - نصف أول - شهري2', subject: 'العلوم', grade: 'الصف الثامن', semester: 'النصف الأول', examType: 'شهري' },
    { name: 'عربي ثامن - نصف أول - نصفي', subject: 'اللغة العربية', grade: 'الصف الثامن', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'رياضيات أول ثانوي - نصف أول - نصفي', subject: 'الرياضيات', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'فيزياء أول ثانوي - نصف أول - شهري1', subject: 'الفيزياء', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'شهري' },
    { name: 'كيمياء أول ثانوي - نصف أول - نصفي', subject: 'الكيمياء', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'أحياء أول ثانوي - نصفي', subject: 'الأحياء', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'عربي أول ثانوي - نصفي', subject: 'اللغة العربية', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'رياضيات ثاني ثانوي - نصفي', subject: 'الرياضيات', grade: 'الثاني الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'فيزياء ثاني ثانوي - شهري1', subject: 'الفيزياء', grade: 'الثاني الثانوي', semester: 'النصف الأول', examType: 'شهري' },
    { name: 'إنجليزي ثاني ثانوي - نصفي', subject: 'اللغة الإنجليزية', grade: 'الثاني الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'إيمان أول ثانوي - نصفي', subject: 'الإيمان', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'نصفي' },
    { name: 'كمبيوتر أول ثانوي - شهري2', subject: 'الكمبيوتر', grade: 'الأول الثانوي', semester: 'النصف الأول', examType: 'شهري' },
  ];

  // ─── Question pools ───
  const TF_QUESTIONS: Record<string, Array<{ text: string; correct: string }>> = {
    'الرياضيات': [
      { text: 'الجذر التربيعي للعدد 64 هو 8', correct: 'صح' },
      { text: 'العدد -5 أكبر من العدد -3', correct: 'خطأ' },
      { text: 'مجموع زوايا المثلث تساوي 180 درجة', correct: 'صح' },
      { text: 'النقطة (0,0) تسمى نقطة الأصل', correct: 'صح' },
      { text: '(-2) × (-3) = -6', correct: 'خطأ' },
      { text: 'المحيط = 2 × π × نصف القطر', correct: 'صح' },
      { text: 'المربع هو مستطيل بضلعين متساويين', correct: 'صح' },
      { text: 'العدد الصحيح ليس عدد نسبي', correct: 'خطأ' },
      { text: 'النهاية عندما x→0 لـ sin(x)/x تساوي 1', correct: 'صح' },
      { text: 'المشتقة الأولى للثابت تساوي صفر', correct: 'صح' },
    ],
    'العلوم': [
      { text: 'الذرة هي أصغر وحدة بنائية للمادة', correct: 'صح' },
      { text: 'الجزيء يتكون من ذرة واحدة فقط', correct: 'خطأ' },
      { text: 'التفاعل الطارد للحرارة يصاحبه امتصاص حرارة', correct: 'خطأ' },
      { text: 'وحدة قياس القوة هي النيوتن', correct: 'صح' },
      { text: 'الكتلة تتغير بتغير المكان', correct: 'خطأ' },
      { text: 'الطاقة لا تفنى ولا تُستحدث', correct: 'صح' },
    ],
    'الفيزياء': [
      { text: 'سرعة الضوء أسرع من سرعة الصوت', correct: 'صح' },
      { text: 'وحدة قياس التردد هي الهيرتز', correct: 'صح' },
      { text: 'العدسة المحدبة تفرق الضوء', correct: 'خطأ' },
      { text: 'المقاومة الكهربائية تتناسب عكسياً مع المقطع', correct: 'صح' },
      { text: 'درجة غليان الماء 90 درجة مئوية', correct: 'خطأ' },
      { text: 'التيار الكهربائي يسري من القطب الموجب إلى السالب', correct: 'صح' },
      { text: 'المجال المغناطيسي حول السلك يتناسب مع شدة التيار', correct: 'صح' },
    ],
    'الكيمياء': [
      { text: 'الجدول الدوري يرتب العناصر حسب العدد الذري', correct: 'صح' },
      { text: 'الروابط الأيونية تنشأ بين ذرتين غير معدنيتين', correct: 'خطأ' },
      { text: 'ال pH المحايد يساوي 7', correct: 'صح' },
      { text: 'المول يساوي 6.022 × 10²³', correct: 'صح' },
      { text: 'الماء مذيب عضوي', correct: 'خطأ' },
      { text: 'العنصر النبيل لا يتفاعل بسهولة', correct: 'صح' },
    ],
    'الأحياء': [
      { text: 'الخلية هي الوحدة الأساسية للحياة', correct: 'صح' },
      { text: 'DNA يوجد في السيتوبلازم', correct: 'خطأ' },
      { text: 'البنكرياس يفرز هرمون الإنسولين', correct: 'صح' },
      { text: 'التمثيل الغذائي البنائي يستهلك طاقة', correct: 'خطأ' },
      { text: 'الكروموسومات موجودة في النواة', correct: 'صح' },
      { text: 'عملية التمثيل الضوئي تحدث في الميتوكوندريا', correct: 'خطأ' },
    ],
    'اللغة العربية': [
      { text: 'الجملة الاسمية تبدأ باسم', correct: 'صح' },
      { text: '"كان" من أخوات إنّ', correct: 'خطأ' },
      { text: 'التشبيه هو عقد مشبه بمشبه به', correct: 'صح' },
      { text: 'النعت يتبع المنعوت في الرفع فقط', correct: 'خطأ' },
      { text: 'الفعل المضارع مبدوء بالتاء', correct: 'خطأ' },
      { text: 'حرف الجر لا يُسبق بحرف عطف', correct: 'صح' },
      { text: 'البدل تابع يُذكر توضيحاً للمتبوع', correct: 'صح' },
    ],
    'اللغة الإنجليزية': [
      { text: 'The past tense of "go" is "went"', correct: 'صح' },
      { text: '"Much" is used with countable nouns', correct: 'خطأ' },
      { text: 'An adjective comes before a noun in English', correct: 'صح' },
      { text: '"She don\'t like" is grammatically correct', correct: 'خطأ' },
      { text: 'The plural of "child" is "children"', correct: 'صح' },
      { text: '"Could" is the past of "can"', correct: 'صح' },
    ],
    'التربية الإسلامية': [
      { text: 'القرآن الكريم نُزل على النبي محمد صلى الله عليه وسلم', correct: 'صح' },
      { text: 'عدد سور القرآن 110 سورة', correct: 'خطأ' },
      { text: 'أركان الإسلام خمسة', correct: 'صح' },
      { text: 'الصلاة هي الركن الثاني', correct: 'خطأ' },
      { text: 'الهجرة كانت من مكة إلى المدينة', correct: 'صح' },
    ],
    'الإيمان': [
      { text: 'أركان الإيمان ستة', correct: 'صح' },
      { text: 'الإيمان بالقدر يعني التسليم لأمر الله', correct: 'صح' },
      { text: 'الملائكة لا يخطئون أبداً', correct: 'صح' },
      { text: 'الكتب السماوية أربعة فقط', correct: 'خطأ' },
    ],
    'الكمبيوتر': [
      { text: 'وحدة المعالجة المركزية تسمى CPU', correct: 'صح' },
      { text: 'RAM هي ذاكرة التخزين الدائم', correct: 'خطأ' },
      { text: 'نظام التشغيل Linux مفتوح المصدر', correct: 'صح' },
      { text: 'HTML هي لغة برمجة', correct: 'خطأ' },
    ],
  };

  const MC_QUESTIONS: Record<string, Array<{ text: string; choices: string[]; correct: string }>> = {
    'الرياضيات': [
      { text: 'ما ناتج (-3) + 7؟', choices: ['-10', '4', '10', '-4'], correct: '4' },
      { text: 'ما مساحة مستطيل طوله 8 وعرضه 5؟', choices: ['13', '40', '26', '80'], correct: '40' },
      { text: 'ما هو الجذر التربيعي للعدد 144؟', choices: ['14', '12', '11', '13'], correct: '12' },
      { text: 'أي مما يلي يمثل معادلة من الدرجة الأولى؟', choices: ['x²+1=0', '2x+3=7', 'x³=8', '√x=4'], correct: '2x+3=7' },
      { text: 'ما قيمة ص في المعادلة 2ص + 6 = 18؟', choices: ['6', '8', '12', '4'], correct: '6' },
      { text: 'ما قيمة ∫ 2x dx؟', choices: ['x²', '2x²', 'x² + C', '2x + C'], correct: 'x² + C' },
    ],
    'العلوم': [
      { text: 'أي مما يلي يمثل عنصراً كيميائياً؟', choices: ['الماء', 'الأكسجين', 'الملح', 'السكر'], correct: 'الأكسجين' },
      { text: 'ما وحدة قياس القوة؟', choices: ['الجول', 'الواط', 'النيوتن', 'الباسكال'], correct: 'النيوتن' },
      { text: 'أي مما يلي يعتبر تغيراً كيميائياً؟', choices: ['تبخر الماء', 'صدأ الحديد', 'ذوبان السكر', 'انصهار الثلج'], correct: 'صدأ الحديد' },
      { text: 'الصيغة الكيميائية للماء هي:', choices: ['H₂', 'CO₂', 'H₂O', 'NaCl'], correct: 'H₂O' },
      { text: 'ما أجهزة جسم الإنسان الرئيسية؟', choices: ['8', '10', '12', '6'], correct: '10' },
    ],
    'الفيزياء': [
      { text: 'ما وحدة قياس التيار الكهربائي؟', choices: ['الفولت', 'الأمبير', 'الأوم', 'الواط'], correct: 'الأمبير' },
      { text: 'القانون الثاني لنيوتن ينص على:', choices: ['لكل فعل رد فعل', 'القوة = الكتلة × التسارع', 'الجسم الساكن يبقى ساكناً', 'الطاقة لا تفنى'], correct: 'القوة = الكتلة × التسارع' },
      { text: 'أي مما يلي موصل جيد للكهرباء؟', choices: ['الخشب', 'النحاس', 'الزجاج', 'البلاستيك'], correct: 'النحاس' },
      { text: 'سرعة الضوء تقريباً:', choices: ['300,000 م/ث', '300,000 كم/ث', '3,000 كم/ث', '30,000 كم/ث'], correct: '300,000 كم/ث' },
      { text: 'وحدة قياس القدرة الكهربائية:', choices: ['الأمبير', 'الفولت', 'الواط', 'الجول'], correct: 'الواط' },
    ],
    'الكيمياء': [
      { text: 'عدد العناصر في الجدول الدوري:', choices: ['100', '108', '118', '120'], correct: '118' },
      { text: 'الصيغة الكيميائية لثاني أكسيد الكربون:', choices: ['CO', 'CO₂', 'C₂O', 'C₂O₂'], correct: 'CO₂' },
      { text: 'أي من التالي غاز نبيل؟', choices: ['الأكسجين', 'النيتروجين', 'النيون', 'الهيدروجين'], correct: 'النيون' },
      { text: 'pH الحمض يكون:', choices: ['أقل من 7', 'يساوي 7', 'أكبر من 7', 'يساوي 14'], correct: 'أقل من 7' },
    ],
    'الأحياء': [
      { text: 'أين يحدث التمثيل الضوئي؟', choices: ['الميتوكوندريا', 'الكلوروبلاست', 'النواة', 'الريبوسوم'], correct: 'الكلوروبلاست' },
      { text: 'كم عدد الكروموسومات في الخلية البشرية؟', choices: ['23', '44', '46', '48'], correct: '46' },
      { text: 'أي هرمون ينظم مستوى السكر في الدم؟', choices: ['الأدرينالين', 'الإنسولين', 'الثيروكسين', 'النمو'], correct: 'الإنسولين' },
      { text: 'ما هو الحمض النووي المسؤول عن التوريث؟', choices: ['RNA', 'DNA', 'ATP', 'ADP'], correct: 'DNA' },
    ],
    'اللغة العربية': [
      { text: 'ما نوع الجملة: "العلم نور"؟', choices: ['جملة فعلية', 'جملة اسمية', 'شبه جملة', 'جملة شرطية'], correct: 'جملة اسمية' },
      { text: 'ما إعراب "الطالبُ" في: جاء الطالبُ؟', choices: ['مفعول به', 'فاعل مرفوع', 'مبتدأ', 'خبر'], correct: 'فاعل مرفوع' },
      { text: 'أي من التالي حرف جر؟', choices: ['إنّ', 'كان', 'من', 'لم'], correct: 'من' },
      { text: 'ما جمع كلمة "كتاب"؟', choices: ['كتابات', 'كُتّاب', 'كتائب', 'كتب'], correct: 'كتب' },
      { text: 'ما نوع الأسلوب: "يا طالبُ اجتهد"؟', choices: ['أسلوب تعجب', 'أسلوب نداء', 'أسلوب نفي', 'أسلوب استفهام'], correct: 'أسلوب نداء' },
    ],
    'اللغة الإنجليزية': [
      { text: 'Choose the correct answer: She ___ to school every day.', choices: ['go', 'goes', 'going', 'gone'], correct: 'goes' },
      { text: 'The opposite of "hot" is:', choices: ['warm', 'cold', 'cool', 'dry'], correct: 'cold' },
      { text: 'Which is a plural noun?', choices: ['child', 'man', 'mice', 'foot'], correct: 'mice' },
      { text: '"I have been studying" is in which tense?', choices: ['Past Simple', 'Present Perfect Continuous', 'Future', 'Past Perfect'], correct: 'Present Perfect Continuous' },
      { text: 'Choose the correct preposition: She is fond ___ reading.', choices: ['at', 'of', 'in', 'on'], correct: 'of' },
    ],
    'التربية الإسلامية': [
      { text: 'ما هي السورة التي تسمى قلب القرآن؟', choices: ['الفاتحة', 'البقرة', 'يس', 'الرحمن'], correct: 'يس' },
      { text: 'ما الركن الأول من أركان الإسلام؟', choices: ['الصلاة', 'الشهادتان', 'الزكاة', 'الصوم'], correct: 'الشهادتان' },
      { text: 'أين كانت غزوة بدر الكبرى؟', choices: ['المدينة', 'بدر', 'أحد', 'خيبر'], correct: 'بدر' },
      { text: 'ما عدد ركعات صلاة الظهر؟', choices: ['2', '3', '4', '5'], correct: '4' },
    ],
    'الإيمان': [
      { text: 'ما الركن الثاني من أركان الإيمان؟', choices: ['الملائكة', 'الكتب', 'الرسل', 'القضاء والقدر'], correct: 'الملائكة' },
      { text: 'عدد الكتب السماوية المذكورة في القرآن:', choices: ['2', '3', '4', '5'], correct: '4' },
      { text: 'من هو أول الأنبياء؟', choices: ['نوح', 'آدم', 'إبراهيم', 'محمد'], correct: 'آدم' },
      { text: 'ما معنى الإيمان بالقضاء والقدر؟', choices: ['التسخط على المصائب', 'التسليم لأمر الله', 'ترك العمل', 'الاعتماد على الآخرين'], correct: 'التسليم لأمر الله' },
    ],
    'الكمبيوتر': [
      { text: 'ما هو اختصار CPU؟', choices: ['Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility'], correct: 'Central Processing Unit' },
      { text: 'أي من التالي لغة ترميز؟', choices: ['Python', 'Java', 'HTML', 'C++'], correct: 'HTML' },
      { text: 'ما وظيفة RAM؟', choices: ['تخزين دائم', 'ذاكرة مؤقتة', 'معالجة البيانات', 'إخراج النتائج'], correct: 'ذاكرة مؤقتة' },
      { text: 'أي نظام تشغيل مفتوح المصدر؟', choices: ['Windows', 'macOS', 'Linux', 'iOS'], correct: 'Linux' },
    ],
  };

  const bankIds: Map<string, string> = new Map();

  for (const bankData of sampleBanks) {
    const existing = await db.questionBank.findFirst({ where: { name: bankData.name } });
    if (existing) {
      bankIds.set(bankData.name, existing.id);
      console.log(`  ⏭️ ${bankData.name} (exists)`);
      continue;
    }

    const subjectRecord = await db.schoolSubject.findFirst({ where: { name: bankData.subject } });

    const bank = await db.questionBank.create({
      data: {
        name: bankData.name,
        subject: bankData.subject,
        grade: bankData.grade,
        semester: bankData.semester,
        examType: bankData.examType,
        subjectId: subjectRecord?.id,
      },
    });
    bankIds.set(bankData.name, bank.id);

    // TF questions
    const tfPool = TF_QUESTIONS[bankData.subject] || TF_QUESTIONS['الرياضيات'];
    const tfCount = bankData.examType === 'شهري' ? rand(5, 7) : rand(8, 10);
    const shuffledTF = [...tfPool].sort(() => Math.random() - 0.5).slice(0, Math.min(tfCount, tfPool.length));

    for (let i = 0; i < shuffledTF.length; i++) {
      const q = shuffledTF[i];
      await db.question.create({
        data: {
          bankId: bank.id,
          type: 'true_false',
          text: q.text,
          choices: null,
          correctAnswer: q.correct,
          maxScore: 1,
          topic: bankData.subject,
          difficulty: pick(['سهل', 'متوسط']),
          orderIndex: i + 1,
        },
      });
    }

    // MC questions
    const mcPool = MC_QUESTIONS[bankData.subject] || MC_QUESTIONS['الرياضيات'];
    const mcCount = bankData.examType === 'شهري' ? rand(5, 8) : rand(10, 15);
    const shuffledMC = [...mcPool].sort(() => Math.random() - 0.5).slice(0, Math.min(mcCount, mcPool.length));

    for (let i = 0; i < shuffledMC.length; i++) {
      const q = shuffledMC[i];
      await db.question.create({
        data: {
          bankId: bank.id,
          type: 'multiple_choice',
          text: q.text,
          choices: JSON.stringify(q.choices),
          correctAnswer: q.correct,
          maxScore: 2,
          topic: bankData.subject,
          difficulty: pick(['سهل', 'متوسط', 'صعب']),
          orderIndex: shuffledTF.length + i + 1,
        },
      });
    }

    console.log(`  ✅ ${bankData.name} → ${shuffledTF.length} صح/خطأ + ${shuffledMC.length} اختيار متعدد`);
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  7. EXAMS + MODELS + RESULTS                          ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📝 [7/10] Creating exams with models and results...');

  const sampleExams = [
    { bankName: 'رياضيات سابع - نصف أول - نصفي', title: 'اختبار نصفي الرياضيات - الصف السابع' },
    { bankName: 'علوم سابع - نصف أول - نصفي', title: 'اختبار نصفي العلوم - الصف السابع' },
    { bankName: 'عربي سابع - نصف أول - شهري2', title: 'اختبار شهري 2 العربية - الصف السابع' },
    { bankName: 'إنجليزي سابع - نصف أول - نصفي', title: 'اختبار نصفي الإنجليزية - الصف السابع' },
    { bankName: 'رياضيات ثامن - نصف أول - نصفي', title: 'اختبار نصفي الرياضيات - الصف الثامن' },
    { bankName: 'عربي ثامن - نصف أول - نصفي', title: 'اختبار نصفي العربية - الصف الثامن' },
    { bankName: 'رياضيات أول ثانوي - نصف أول - نصفي', title: 'اختبار نصفي الرياضيات - الأول الثانوي' },
    { bankName: 'فيزياء أول ثانوي - نصف أول - شهري1', title: 'اختبار شهري 1 الفيزياء - الأول الثانوي' },
    { bankName: 'كيمياء أول ثانوي - نصف أول - نصفي', title: 'اختبار نصفي الكيمياء - الأول الثانوي' },
    { bankName: 'رياضيات ثاني ثانوي - نصفي', title: 'اختبار نصفي الرياضيات - الثاني الثانوي' },
    { bankName: 'فيزياء ثاني ثانوي - شهري1', title: 'اختبار شهري 1 الفيزياء - الثاني الثانوي' },
    { bankName: 'إنجليزي ثاني ثانوي - نصفي', title: 'اختبار نصفي الإنجليزية - الثاني الثانوي' },
  ];

  let totalResults = 0;

  for (const examData of sampleExams) {
    const bankId = bankIds.get(examData.bankName);
    if (!bankId) continue;

    const bank = await db.questionBank.findUnique({ where: { id: bankId } });
    if (!bank) continue;

    const existingExam = await db.exam.findFirst({ where: { title: examData.title } });
    if (existingExam) {
      // Still count its results
      const existingResults = await db.result.count({
        where: { sheet: { examId: existingExam.id } }
      });
      totalResults += existingResults;
      console.log(`  ⏭️ ${examData.title} (exists, ${existingResults} results)`);
      continue;
    }

    const questions = await db.question.findMany({
      where: { bankId },
      orderBy: { orderIndex: 'asc' },
    });
    if (questions.length === 0) continue;

    const tfQuestions = questions.filter(q => q.type === 'true_false');
    const mcQuestions = questions.filter(q => q.type === 'multiple_choice');

    const exam = await db.exam.create({
      data: {
        title: examData.title,
        bankId,
        modelsCount: 3,
        tfCount: tfQuestions.length,
        mcCount: mcQuestions.length,
        essayCount: 0,
        schoolName: 'مدرسة النور',
        status: 'active',
        grade: bank.grade,
        semester: bank.semester,
        examType: bank.examType,
      },
    });

    // Create 3 models
    for (let m = 0; m < 3; m++) {
      const model = await db.examModel.create({
        data: {
          examId: exam.id,
          name: `نموذج ${String.fromCharCode(1571 + m)}`,
          modelNumber: m + 1,
          modelCode: `EX${exam.id.slice(-4)}-M${m + 1}`,
          qrData: JSON.stringify({ examId: exam.id, modelNumber: m + 1 }),
        },
      });

      const shuffled = [...questions].sort(() => Math.random() - 0.5);
      for (let qi = 0; qi < shuffled.length; qi++) {
        const q = shuffled[qi];
        await db.examQuestion.create({
          data: {
            modelId: model.id,
            examId: exam.id,
            questionText: q.text,
            type: q.type,
            choices: q.choices,
            correctAnswer: q.correctAnswer,
            maxScore: q.maxScore,
            topic: q.topic,
            difficulty: q.difficulty,
            questionOrder: qi + 1,
          },
        });
      }
    }

    // Fetch created models for this exam
    const examModels = await db.examModel.findMany({ where: { examId: exam.id } });

    // Generate results for students
    const students = await db.student.findMany({
      where: { grade: exam.grade },
      take: rand(20, 35),
    });

    for (const student of students) {
      const model = pick(examModels.length ? examModels : []);
      if (!model) break;

      const maxScore = (exam.tfCount * 1) + (exam.mcCount * 2);
      const baseScore = 55 + Math.random() * 35;
      const totalScore = Math.min(maxScore, Math.max(0, Math.round((baseScore / 100) * maxScore)));
      const percentage = Math.round((totalScore / maxScore) * 100);

      let gradeLabel = 'راسب';
      if (percentage >= 90) gradeLabel = 'ممتاز';
      else if (percentage >= 80) gradeLabel = 'جيد جداً';
      else if (percentage >= 70) gradeLabel = 'جيد';
      else if (percentage >= 60) gradeLabel = 'مقبول';

      const correct = Math.round(percentage / 100 * (exam.tfCount + exam.mcCount));
      const total = exam.tfCount + exam.mcCount;

      const sheet = await db.answerSheet.create({
        data: {
          examId: exam.id,
          modelId: model.id,
          studentName: student.name,
          status: 'graded',
        },
      });

      await db.result.create({
        data: {
          sheetId: sheet.id,
          modelId: model.id,
          studentId: student.id,
          studentName: student.name,
          totalScore,
          maxScore,
          percentage,
          correctAnswers: correct,
          wrongAnswers: total - correct,
          unanswered: Math.max(0, total - correct - rand(0, 3)),
          gradeLabel,
          answers: JSON.stringify({ generated: true }),
        },
      });
      totalResults++;
    }
    console.log(`  ✅ ${examData.title} → 3 نماذج × ${students.length} نتيجة`);
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  8. ACADEMIC EVENTS (Calendar)                        ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📅 [8/10] Creating academic events...');
  const events = [
    { title: 'بداية الفصل الدراسي الأول', description: 'استقبال الطلاب وتوزيع الكتب المدرسية', startDate: '2025-09-01', endDate: '2025-09-03', type: 'event', grade: null },
    { title: 'اختبارات شهرية - الدورة الأولى', description: 'اختبارات شهرية لجميع الصفوف', startDate: '2025-10-15', endDate: '2025-10-20', type: 'exam', grade: null },
    { title: 'إجازة نصف العام', description: 'إجازة نصف العام الدراسي', startDate: '2025-12-20', endDate: '2026-01-10', type: 'holiday', grade: null },
    { title: 'اختبارات نصف العام', description: 'اختبارات نصفي النصف الأول', startDate: '2025-12-10', endDate: '2025-12-18', type: 'exam', grade: null },
    { title: 'اجتماع أولياء الأمور', description: 'اجتماع لمناقشة مستوى الطلاب', startDate: '2025-11-05', endDate: null, type: 'meeting', grade: 'الصف السابع' },
    { title: 'مسابقة القرآن الكريم', description: 'مسابقة حفظ وتلاوة القرآن الكريم', startDate: '2025-11-15', endDate: null, type: 'event', grade: null },
    { title: 'موعد تسليم الواجبات', description: 'آخر موعد لتسليم واجب الرياضيات', startDate: '2025-10-25', endDate: null, type: 'deadline', grade: 'الصف السابع' },
    { title: 'اختبارات شهرية - الدورة الثانية', description: 'اختبارات شهرية لجميع الصفوف', startDate: '2025-11-20', endDate: '2025-11-25', type: 'exam', grade: null },
    { title: 'بداية الفصل الدراسي الثاني', description: 'بداية الفصل الثاني للعام الدراسي', startDate: '2026-01-11', endDate: '2026-01-13', type: 'event', grade: null },
    { title: 'اختبارات نهاية العام', description: 'اختبارات نهائية لجميع المراحل', startDate: '2026-05-15', endDate: '2026-05-25', type: 'exam', grade: null },
    { title: 'يوم المعلم', description: 'احتفال بيوم المعلم العالمي', startDate: '2025-10-05', endDate: null, type: 'event', grade: null },
    { title: 'مسابقة العلوم', description: 'معرض ومسابقة في العلوم والابتكار', startDate: '2026-02-10', endDate: '2026-02-12', type: 'event', grade: 'الأول الثانوي' },
    { title: 'تسليم الرسوم الدراسية', description: 'آخر موعد لتسليم الرسوم الدراسية', startDate: '2025-10-01', endDate: null, type: 'deadline', grade: null },
  ];

  for (const event of events) {
    const existing = await db.academicEvent.findFirst({ where: { title: event.title } });
    if (!existing) {
      await db.academicEvent.create({ data: event });
      console.log(`  ✅ ${event.title}`);
    } else {
      console.log(`  ⏭️ ${event.title} (exists)`);
    }
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  9. ANNOUNCEMENTS                                      ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n📢 [9/10] Creating announcements...');
  const announcements = [
    { title: 'مرحباً بطلابنا الأعزاء', content: 'نتمنى لعام دراسي مليء بالنجاح والتفوق. يرجى الالتزام بالحضور والانضباط في المواعيد المحددة. تذكروا أن النجاح يبدأ بالانضباط والمثابرة.', type: 'info', grade: null },
    { title: 'تسليم الكتب المدرسية', content: 'يُرجى من جميع الطلاب استلام الكتب المدرسية من مكتبة المدرسة خلال الأسبوع الأول. يجب إحضار بطاقة الطالب.', type: 'important', grade: null },
    { title: 'مواعيد الاختبارات الشهرية', content: 'تبدأ اختبارات شهر أكتوبر الشهرية يوم الأحد 2025/10/15. يرجى الاستعداد والتأكد من تغطية جميع المنهج المطلوب.', type: 'urgent', grade: null },
    { title: 'نتائج اختبارات الشهر الأول', content: 'تم إعلان نتائج اختبارات الشهر الأول. يمكن للطلاب وأولياء الأمور الاطلاع على النتائج من خلال النظام.', type: 'info', grade: 'الصف السابع' },
    { title: 'برنامج تقوية الطلاب المتعثرين', content: 'تعلن المدرسة عن فتح برنامج تقوية مجاني للطلاب في مادتي الرياضيات والعلوم. يبدأ البرنامج يوم الأحد القادم.', type: 'important', grade: 'الصف الثامن' },
    { title: 'تحديث: تغيير موعد الاجتماع', content: 'تم تغيير موعد اجتماع أولياء أمور الصف الأول الثانوي إلى يوم الأحد بدلاً من يوم السبت.', type: 'urgent', grade: 'الأول الثانوي' },
  ];

  for (const ann of announcements) {
    const existing = await db.announcement.findFirst({ where: { title: ann.title } });
    if (!existing) {
      await db.announcement.create({ data: { ...ann, createdBy: 'admin' } });
      console.log(`  ✅ ${ann.title}`);
    } else {
      console.log(`  ⏭️ ${ann.title} (exists)`);
    }
  }

  // ╔═══════════════════════════════════════════════════════╗
  // ║  10. FEE PAYMENTS                                      ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n💰 [10/10] Creating fee payments...');

  const studentsAll = await db.student.findMany({ take: 60 });
  let totalFees = 0;

  const feeAmounts: Record<string, number> = {
    'الصف السابع': 15000,
    'الصف الثامن': 15000,
    'الأول الثانوي': 20000,
    'الثاني الثانوي': 25000,
  };

  for (const student of studentsAll) {
    const amount = feeAmounts[student.grade || 'الصف السابع'] || 15000;
    const randVal = Math.random();

    if (randVal < 0.5) {
      // Fully paid
      await db.feePayment.create({
        data: {
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          amount,
          paidAmount: amount,
          status: 'paid',
          semester: 'النصف الأول',
          paymentDate: '2025-09-15',
          paymentMethod: pick(['cash', 'bank', 'transfer']),
          receiptNumber: `REC-${String(totalFees + 1).padStart(5, '0')}`,
        },
      });
    } else if (randVal < 0.75) {
      // Partially paid
      await db.feePayment.create({
        data: {
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          amount,
          paidAmount: Math.round(amount * 0.5),
          status: 'partial',
          semester: 'النصف الأول',
          paymentDate: '2025-09-20',
          paymentMethod: 'cash',
          receiptNumber: `REC-${String(totalFees + 1).padStart(5, '0')}`,
          notes: 'تم دفع النصف الأول',
        },
      });
    } else {
      // Pending
      await db.feePayment.create({
        data: {
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          amount,
          paidAmount: 0,
          status: 'pending',
          semester: 'النصف الأول',
          notes: 'لم يتم الدفع بعد',
        },
      });
    }
    totalFees++;
  }
  console.log(`  ✅ ${totalFees} سجل رسوم تم إنشاؤه`);

  // ╔═══════════════════════════════════════════════════════╗
  // ║  BONUS: NOTIFICATIONS + AUDIT LOG                     ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n🔔 Creating notifications and audit logs...');

  const notifications = [
    { type: 'success', title: 'تم إنشاء حسابك بنجاح', message: 'مرحباً بك في نظام مسبك الامتحانات', read: true },
    { type: 'info', title: 'تحديث النظام', message: 'تم تحديث النظام إلى الإصدار الأحدث', read: true },
    { type: 'warning', title: 'تنبيه: اختبارات قادمة', message: 'اختبارات شهرية خلال أسبوعين', read: false },
    { type: 'info', title: 'تقرير الحضور', message: 'تم إعداد تقرير الحضور الأسبوعي', read: false },
    { type: 'success', title: 'اكتمال التصحيح', message: 'تم الانتهاء من تصحيح اختبارات الرياضيات', read: true },
    { type: 'error', title: 'تنبيه مهم', message: 'يوجد 5 طلاب لم يسلموا واجب العلوم', read: false },
  ];

  for (const notif of notifications) {
    await db.notification.create({ data: notif });
  }
  console.log('  ✅ 6 إشعارات');

  const auditLogs = [
    { userName: 'admin', action: 'login', entity: 'user', details: 'تسجيل دخول ناجح' },
    { userName: 'admin', action: 'create', entity: 'student', details: 'إضافة 30 طالب جديد' },
    { userName: 'admin', action: 'create', entity: 'exam', details: 'إنشاء اختبار نصفي الرياضيات' },
    { userName: 'admin', action: 'export', entity: 'results', details: 'تصدير نتائج اختبار العلوم' },
    { userName: 'admin', action: 'update', entity: 'settings', details: 'تحديث إعدادات المدرسة' },
    { userName: 'admin', action: 'import', entity: 'students', details: 'استيراد بيانات الطلاب من Excel' },
    { userName: 'admin', action: 'create', entity: 'teacher', details: 'إضافة معلم جديد' },
    { userName: 'admin', action: 'create', entity: 'announcement', details: 'نشر إعلان جديد' },
  ];

  for (const log of auditLogs) {
    await db.auditLog.create({ data: { ...log, createdAt: new Date(Date.now() - rand(0, 30) * 86400000) } });
  }
  console.log('  ✅ 8 سجلات تدقيق');

  // ╔═══════════════════════════════════════════════════════╗
  // ║  BONUS: ADDITIONAL USERS (teacher accounts)           ║
  // ╚═══════════════════════════════════════════════════════╝
  console.log('\n👤 Creating additional user accounts...');

  const additionalUsers = [
    { username: 'teacher1', password: 'teacher123', displayName: 'أ. محمد أحمد', role: 'teacher', email: 'm.ahmed@school.ye' },
    { username: 'teacher2', password: 'teacher123', displayName: 'أ. فاطمة الشميري', role: 'teacher', email: 'f.shamiri@school.ye' },
  ];

  for (const u of additionalUsers) {
    const existing = await db.user.findFirst({ where: { username: u.username } });
    if (!existing) {
      const hashedPassword = await bcrypt.hash(u.password, 12);
      await db.user.create({
        data: {
          username: u.username,
          password: hashedPassword,
          displayName: u.displayName,
          role: u.role,
          email: u.email,
          isActive: true,
        },
      });
      console.log(`  ✅ ${u.username} / ${u.password}`);
    } else {
      console.log(`  ⏭️ ${u.username} (exists)`);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════
  console.log('\n═══════════════════════════════════════════════════');
  console.log('  ✅ تم إنشاء البيانات التجريبية بنجاح!');
  console.log('═══════════════════════════════════════════════════');
  console.log(`  👥 الطلاب:          ${totalStudents}`);
  console.log(`  👨‍🏫 المعلمون:        ${teacherData.length}`);
  console.log(`  📚 الأقسام:         ${sections.length}`);
  console.log(`  📋 سجلات الحضور:    ${totalAttendance}`);
  console.log(`  📊 الدرجات:         ${totalGrades}`);
  console.log(`  📖 بنوك الأسئلة:    ${sampleBanks.length}`);
  console.log(`  📝 الاختبارات:      ${sampleExams.length}`);
  console.log(`  📈 النتائج:         ${totalResults}`);
  console.log(`  📅 الأحداث:         ${events.length}`);
  console.log(`  📢 الإعلانات:       ${announcements.length}`);
  console.log(`  💰 الرسوم:          ${totalFees}`);
  console.log('═══════════════════════════════════════════════════');
  console.log('  🔐 حسابات الدخول:');
  console.log('     مدير:   admin / admin123');
  console.log('     معلم:   teacher1 / teacher123');
  console.log('     معلم:   teacher2 / teacher123');
  console.log('═══════════════════════════════════════════════════');
}

seed()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
