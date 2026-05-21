import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const G7 = 'الصف السابع';
const G8 = 'الصف الثامن';
const G1S = 'الأول الثانوي';
const G2S = 'الثاني الثانوي';

interface SubjectSeed {
  name: string;
  nameEn?: string;
  grades: string[];
  isCore: boolean;
  orderIndex: number;
  hasSubSubjects?: boolean;
  children?: { name: string; nameEn?: string; orderIndex: number }[];
}

async function main() {
  console.log('🗑️  Clearing existing SchoolSubject data...');

  // Delete children first (those with parentId) to avoid FK violations
  const children = await prisma.schoolSubject.findMany({
    where: { parentId: { not: null } },
    select: { id: true },
  });
  if (children.length > 0) {
    await prisma.schoolSubject.deleteMany({
      where: { id: { in: children.map(c => c.id) } },
    });
    console.log(`  Deleted ${children.length} child subjects`);
  }

  // Now delete parents
  const parentCount = await prisma.schoolSubject.count();
  if (parentCount > 0) {
    await prisma.schoolSubject.deleteMany();
    console.log(`  Deleted ${parentCount} parent subjects`);
  }

  // Delete existing curriculum topics
  const topicCount = await prisma.curriculumTopic.count();
  if (topicCount > 0) {
    await prisma.curriculumTopic.deleteMany();
    console.log(`  Deleted ${topicCount} curriculum topics`);
  }

  console.log('\n📖 Seeding Yemeni education structure (2024-2025)...\n');
  console.log('  Source: وزارة التربية والتعليم - صنعاء\n');

  // ══════════════════════════════════════════════════════════════
  // الصف السابع (المرحلة الأساسية)
  // ══════════════════════════════════════════════════════════════
  const grade7Subjects: SubjectSeed[] = [
    {
      name: 'القرآن الكريم',
      nameEn: 'Holy Quran',
      grades: [G7],
      isCore: true,
      orderIndex: 1,
    },
    {
      name: 'التربية الإسلامية',
      nameEn: 'Islamic Education',
      grades: [G7],
      isCore: true,
      orderIndex: 2,
    },
    {
      name: 'اللغة العربية',
      nameEn: 'Arabic Language',
      grades: [G7],
      isCore: true,
      orderIndex: 3,
    },
    {
      name: 'اللغة الإنجليزية',
      nameEn: 'English Language',
      grades: [G7],
      isCore: true,
      orderIndex: 4,
    },
    {
      name: 'الرياضيات',
      nameEn: 'Mathematics',
      grades: [G7],
      isCore: true,
      orderIndex: 5,
    },
    {
      name: 'العلوم',
      nameEn: 'Science',
      grades: [G7],
      isCore: true,
      orderIndex: 6,
    },
    {
      name: 'التاريخ',
      nameEn: 'History',
      grades: [G7],
      isCore: true,
      orderIndex: 7,
    },
    {
      name: 'الجغرافيا',
      nameEn: 'Geography',
      grades: [G7],
      isCore: true,
      orderIndex: 8,
    },
    {
      name: 'التربية الوطنية',
      nameEn: 'National Education',
      grades: [G7],
      isCore: true,
      orderIndex: 9,
    },
  ];

  // ══════════════════════════════════════════════════════════════
  // الصف الثامن (المرحلة الأساسية)
  // ══════════════════════════════════════════════════════════════
  const grade8Subjects: SubjectSeed[] = [
    {
      name: 'القرآن الكريم',
      nameEn: 'Holy Quran',
      grades: [G8],
      isCore: true,
      orderIndex: 1,
    },
    {
      name: 'التربية الإسلامية',
      nameEn: 'Islamic Education',
      grades: [G8],
      isCore: true,
      orderIndex: 2,
    },
    {
      name: 'اللغة العربية',
      nameEn: 'Arabic Language',
      grades: [G8],
      isCore: true,
      orderIndex: 3,
    },
    {
      name: 'اللغة الإنجليزية',
      nameEn: 'English Language',
      grades: [G8],
      isCore: true,
      orderIndex: 4,
    },
    {
      name: 'الرياضيات',
      nameEn: 'Mathematics',
      grades: [G8],
      isCore: true,
      orderIndex: 5,
    },
    {
      name: 'العلوم',
      nameEn: 'Science',
      grades: [G8],
      isCore: true,
      orderIndex: 6,
    },
    {
      name: 'التاريخ',
      nameEn: 'History',
      grades: [G8],
      isCore: true,
      orderIndex: 7,
    },
    {
      name: 'الجغرافيا',
      nameEn: 'Geography',
      grades: [G8],
      isCore: true,
      orderIndex: 8,
    },
    {
      name: 'التربية الوطنية',
      nameEn: 'National Education',
      grades: [G8],
      isCore: true,
      orderIndex: 9,
    },
  ];

  // ══════════════════════════════════════════════════════════════
  // الصف العاشر - الأول الثانوي
  // ══════════════════════════════════════════════════════════════
  const grade1Secondary: SubjectSeed[] = [
    {
      name: 'القرآن الكريم',
      nameEn: 'Holy Quran',
      grades: [G1S],
      isCore: true,
      orderIndex: 1,
    },
    {
      name: 'الإيمان',
      nameEn: 'Faith (Aqeedah)',
      grades: [G1S],
      isCore: true,
      orderIndex: 2,
    },
    {
      name: 'الفقه والحديث',
      nameEn: 'Fiqh & Hadith',
      grades: [G1S],
      isCore: true,
      orderIndex: 3,
    },
    {
      name: 'السيرة النبوية',
      nameEn: 'Prophetic Biography',
      grades: [G1S],
      isCore: true,
      orderIndex: 4,
    },
    {
      name: 'اللغة العربية',
      nameEn: 'Arabic Language',
      grades: [G1S],
      isCore: true,
      orderIndex: 5,
      hasSubSubjects: true,
      children: [
        { name: 'النحو', nameEn: 'Grammar', orderIndex: 1 },
        { name: 'القراءة', nameEn: 'Reading', orderIndex: 2 },
        { name: 'الأدب', nameEn: 'Literature', orderIndex: 3 },
      ],
    },
    {
      name: 'اللغة الإنجليزية',
      nameEn: 'English Language',
      grades: [G1S],
      isCore: true,
      orderIndex: 6,
    },
    {
      name: 'الرياضيات',
      nameEn: 'Mathematics',
      grades: [G1S],
      isCore: true,
      orderIndex: 7,
    },
    {
      name: 'الفيزياء',
      nameEn: 'Physics',
      grades: [G1S],
      isCore: true,
      orderIndex: 8,
    },
    {
      name: 'الكيمياء',
      nameEn: 'Chemistry',
      grades: [G1S],
      isCore: true,
      orderIndex: 9,
    },
    {
      name: 'الأحياء',
      nameEn: 'Biology',
      grades: [G1S],
      isCore: true,
      orderIndex: 10,
    },
    {
      name: 'التاريخ',
      nameEn: 'History',
      grades: [G1S],
      isCore: true,
      orderIndex: 11,
    },
    {
      name: 'الجغرافيا',
      nameEn: 'Geography',
      grades: [G1S],
      isCore: true,
      orderIndex: 12,
    },
    {
      name: 'المجتمع اليمني',
      nameEn: 'Yemeni Society',
      grades: [G1S],
      isCore: true,
      orderIndex: 13,
    },
    {
      name: 'الكمبيوتر',
      nameEn: 'Computer',
      grades: [G1S],
      isCore: false,
      orderIndex: 14,
    },
  ];

  // ══════════════════════════════════════════════════════════════
  // الصف الحادي عشر - الثاني الثانوي (علمي)
  // ══════════════════════════════════════════════════════════════
  const grade2Secondary: SubjectSeed[] = [
    {
      name: 'القرآن الكريم',
      nameEn: 'Holy Quran',
      grades: [G2S],
      isCore: true,
      orderIndex: 1,
    },
    {
      name: 'الإيمان',
      nameEn: 'Faith (Aqeedah)',
      grades: [G2S],
      isCore: true,
      orderIndex: 2,
    },
    {
      name: 'الفقه والحديث',
      nameEn: 'Fiqh & Hadith',
      grades: [G2S],
      isCore: true,
      orderIndex: 3,
    },
    {
      name: 'السيرة النبوية',
      nameEn: 'Prophetic Biography',
      grades: [G2S],
      isCore: true,
      orderIndex: 4,
    },
    {
      name: 'اللغة العربية',
      nameEn: 'Arabic Language',
      grades: [G2S],
      isCore: true,
      orderIndex: 5,
      hasSubSubjects: true,
      children: [
        { name: 'النحو', nameEn: 'Grammar', orderIndex: 1 },
        { name: 'القراءة', nameEn: 'Reading', orderIndex: 2 },
        { name: 'الأدب', nameEn: 'Literature', orderIndex: 3 },
      ],
    },
    {
      name: 'اللغة الإنجليزية',
      nameEn: 'English Language',
      grades: [G2S],
      isCore: true,
      orderIndex: 6,
    },
    {
      name: 'الرياضيات',
      nameEn: 'Mathematics',
      grades: [G2S],
      isCore: true,
      orderIndex: 7,
    },
    {
      name: 'الفيزياء',
      nameEn: 'Physics',
      grades: [G2S],
      isCore: true,
      orderIndex: 8,
    },
    {
      name: 'الكيمياء',
      nameEn: 'Chemistry',
      grades: [G2S],
      isCore: true,
      orderIndex: 9,
    },
    {
      name: 'الأحياء',
      nameEn: 'Biology',
      grades: [G2S],
      isCore: true,
      orderIndex: 10,
    },
    {
      name: 'الكمبيوتر',
      nameEn: 'Computer',
      grades: [G2S],
      isCore: false,
      orderIndex: 11,
    },
  ];

  // ══════════════════════════════════════════════════════════════
  // Seed all subjects
  // ══════════════════════════════════════════════════════════════
  const allSubjects = [...grade7Subjects, ...grade8Subjects, ...grade1Secondary, ...grade2Secondary];

  const createdIds: { name: string; id: string; childCount: number; grades: string[] }[] = [];

  for (const subject of allSubjects) {
    const created = await prisma.schoolSubject.create({
      data: {
        name: subject.name,
        nameEn: subject.nameEn || null,
        grades: JSON.stringify(subject.grades),
        isCore: subject.isCore,
        orderIndex: subject.orderIndex,
        hasSubSubjects: subject.hasSubSubjects ?? false,
      },
    });

    let childCount = 0;
    if (subject.children && subject.children.length > 0) {
      for (const child of subject.children) {
        await prisma.schoolSubject.create({
          data: {
            name: child.name,
            nameEn: child.nameEn || null,
            grades: JSON.stringify(subject.grades),
            isCore: subject.isCore,
            orderIndex: child.orderIndex,
            parentId: created.id,
            hasSubSubjects: false,
          },
        });
        childCount++;
      }
    }

    createdIds.push({ name: subject.name, id: created.id, childCount, grades: subject.grades });
    const gradeLabel = subject.grades.join(' + ');
    console.log(`  ✅ ${subject.name} (${gradeLabel})${childCount > 0 ? ` → ${childCount} تفرعات` : ''}`);
  }

  // ══════════════════════════════════════════════════════════════
  // Summary
  // ══════════════════════════════════════════════════════════════
  console.log('\n📊 ملخص البيانات المنزرعة:');
  console.log('═'.repeat(55));

  const g7Count = grade7Subjects.length;
  const g8Count = grade8Subjects.length;
  const g1sCount = grade1Secondary.length;
  const g2sCount = grade2Secondary.length;

  console.log(`  📘 ${G7}: ${g7Count} مواد`);
  console.log(`  📗 ${G8}: ${g8Count} مواد`);
  console.log(`  📙 ${G1S}: ${g1sCount} مواد (${grade1Secondary.filter(s => s.isCore).length} أساسية + ${grade1Secondary.filter(s => !s.isCore).length} غير أساسية)`);
  console.log(`  📕 ${G2S}: ${g2sCount} مواد (${grade2Secondary.filter(s => s.isCore).length} أساسية + ${grade2Secondary.filter(s => !s.isCore).length} غير أساسية)`);
  console.log('─'.repeat(55));

  const totalParents = createdIds.length;
  const totalChildren = createdIds.reduce((sum, s) => sum + s.childCount, 0);
  const total = totalParents + totalChildren;

  console.log(`  إجمالي المواد الرئيسية:  ${totalParents}`);
  console.log(`  إجمالي التفرعات:         ${totalChildren}`);
  console.log(`  الإجمالي الكلي:          ${total}`);

  const dbCount = await prisma.schoolSubject.count();
  const dbChildren = await prisma.schoolSubject.count({ where: { parentId: { not: null } } });
  const dbParents = await prisma.schoolSubject.count({ where: { parentId: null } });
  console.log(`\n  ✅ التحقق من قاعدة البيانات: ${dbCount} (${dbParents} رئيسية + ${dbChildren} فرعية)`);
}

main()
  .catch((e) => {
    console.error('❌ فشل في الزرع:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
