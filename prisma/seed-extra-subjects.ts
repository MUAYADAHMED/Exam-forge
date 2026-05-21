import { db } from '../src/lib/db';

// Additional subjects to add to the system
const EXTRA_SUBJECTS = [
  {
    name: 'التربية الوطنية',
    nameEn: 'National Education',
    grades: ['الصف السابع', 'الصف الثامن'],
    isCore: false,
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'حقوق الطفل وواجباته', description: 'الحقوق الأساسية للطفل في الدستور والقانون' },
        { unit: 'الوحدة الأولى', title: 'الوحدة الوطنية والانتماء', description: 'أهمية الوحدة الوطنية والولاء للوطن' },
        { unit: 'الوحدة الثانية', title: 'المجتمع المدني والمؤسسات', description: 'دور المؤسسات المجتمعية في بناء الوطن' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'الديمقراطية والمشاركة', description: 'مبادئ الديمقراطية والمشاركة السياسية' },
        { unit: 'الوحدة الثانية', title: 'الدستور والقوانين', description: 'أهمية الدستور وسيادة القانون' },
        { unit: 'الوحدة الثانية', title: 'حقوق الإنسان في اليمن', description: 'الحقوق والحريات الأساسية في الدستور اليمني' },
      ],
    },
  },
  {
    name: 'المهارات الحاسوبية',
    nameEn: 'Computer Skills',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    isCore: false,
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'أساسيات البرمجة', description: 'مفاهيم البرمجة والخوارزميات' },
        { unit: 'الفصل الثاني', title: 'تصميم المواقع الإلكترونية', description: 'أساسيات HTML وCSS' },
        { unit: 'الفصل الثالث', title: 'قواعد البيانات', description: 'مقدمة في قواعد البيانات وإدارتها' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'البرمجة المتقدمة', description: 'هياكل البيانات المتقدمة' },
        { unit: 'الفصل الثاني', title: 'الأمن السيبراني', description: 'حماية البيانات والخصوصية الرقمية' },
        { unit: 'الفصل الثالث', title: 'الذكاء الاصطناعي', description: 'مقدمة في الذكاء الاصطناعي وتطبيقاته' },
      ],
    },
  },
];

async function seedExtraSubjects() {
  console.log('🌱 Seeding extra subjects...');

  for (const subject of EXTRA_SUBJECTS) {
    const existing = await db.schoolSubject.findFirst({ where: { name: subject.name } });
    let subjectRecord;

    if (!existing) {
      subjectRecord = await db.schoolSubject.create({
        data: {
          name: subject.name,
          nameEn: subject.nameEn,
          grades: JSON.stringify(subject.grades),
          isCore: subject.isCore,
          orderIndex: 100 + EXTRA_SUBJECTS.indexOf(subject),
        },
      });
      console.log(`  ✅ Created subject: ${subject.name}`);
    } else {
      subjectRecord = existing;
      console.log(`  ⏭️ Subject already exists: ${subject.name}`);
      continue;
    }

    // Seed topics for this subject
    for (const [grade, topics] of Object.entries(subject.topics)) {
      for (let i = 0; i < topics.length; i++) {
        const topic = topics[i] as { unit: string; title: string; description: string };
        const existingTopic = await db.curriculumTopic.findFirst({
          where: { subjectId: subjectRecord.id, grade, title: topic.title },
        });
        if (!existingTopic) {
          await db.curriculumTopic.create({
            data: {
              subjectId: subjectRecord.id,
              grade,
              unit: topic.unit,
              title: topic.title,
              description: topic.description,
              orderIndex: i + 1,
            },
          });
        }
      }
    }
    console.log(`  📖 Seeded topics for ${subject.name}`);
  }

  console.log('✅ Extra subjects seed completed!');
}

seedExtraSubjects()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
