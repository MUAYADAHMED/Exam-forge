import { db } from '../src/lib/db';

const DEFAULT_GRADING_SCALE = [
  { minScore: 90, maxScore: 100, gradeLabel: 'ممتاز', gradeEn: 'Excellent', color: '#22c55e', passMark: true, orderIndex: 1 },
  { minScore: 80, maxScore: 89, gradeLabel: 'جيد جداً', gradeEn: 'Very Good', color: '#3b82f6', passMark: true, orderIndex: 2 },
  { minScore: 70, maxScore: 79, gradeLabel: 'جيد', gradeEn: 'Good', color: '#f59e0b', passMark: true, orderIndex: 3 },
  { minScore: 60, maxScore: 69, gradeLabel: 'مقبول', gradeEn: 'Pass', color: '#f97316', passMark: true, orderIndex: 4 },
  { minScore: 0, maxScore: 59, gradeLabel: 'راسب', gradeEn: 'Fail', color: '#ef4444', passMark: false, orderIndex: 5 },
];

const GRADES = [
  'الصف السابع',
  'الصف الثامن',
  'الأول الثانوي',
  'الثاني الثانوي',
];

async function seed() {
  console.log('🌱 Starting clean seed...');

  // 1. Seed grading scale
  console.log('📝 Seeding grading scale...');
  for (const g of DEFAULT_GRADING_SCALE) {
    const existing = await db.gradingScale.findFirst({ where: { gradeLabel: g.gradeLabel } });
    if (!existing) {
      await db.gradingScale.create({ data: g });
      console.log(`  ✅ Created: ${g.gradeLabel}`);
    } else {
      console.log(`  ⏭️ Exists: ${g.gradeLabel}`);
    }
  }

  // 2. Seed default school settings
  console.log('\n⚙️ Seeding school settings...');
  const defaultSettings = [
    { key: 'schoolName', value: 'مدرسة النور' },
    { key: 'academicYear', value: '2025-2026' },
    { key: 'logoUrl', value: '' },
    { key: 'grades', value: JSON.stringify(GRADES) },
    { key: 'passPercentage', value: '60' },
  ];
  for (const s of defaultSettings) {
    const existing = await db.schoolSettings.findUnique({ where: { key: s.key } });
    if (!existing) {
      await db.schoolSettings.create({ data: s });
      console.log(`  ✅ Setting: ${s.key}`);
    } else {
      console.log(`  ⏭️ Setting exists: ${s.key}`);
    }
  }

  // 3. Seed admin user
  console.log('\n👤 Seeding admin user...');
  const crypto = await import('crypto');
  const hashedPassword = crypto.createHash('sha256').update('admin123').digest('hex');
  
  const existingAdmin = await db.user.findFirst({ where: { username: 'admin' } });
  if (!existingAdmin) {
    await db.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        displayName: 'مدير النظام',
        role: 'admin',
        isActive: true,
      },
    });
    console.log('  ✅ Admin user created (admin / admin123)');
  } else {
    console.log('  ⏭️ Admin user exists');
  }

  // 4. Seed curriculum topics for existing subjects
  console.log('\n📚 Seeding curriculum topics...');
  
  const findSubject = async (name: string, grade: string) => {
    return db.schoolSubject.findFirst({ where: { name, grades: { contains: grade } } });
  };

  const topicSets: { subjectName: string; grade: string; topics: { unit: string; title: string; description: string }[] }[] = [
    // ════════════════════════════════════════════════════
    // الصف السابع
    // ════════════════════════════════════════════════════
    {
      subjectName: 'القرآن الكريم',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'سور مكية مختارة', description: 'حفظ وتفسير سور مكية قصيرة' },
        { unit: 'الوحدة الثانية', title: 'سور مدنية مختارة', description: 'حفظ وتفسير سور مدنية قصيرة' },
        { unit: 'الوحدة الثالثة', title: 'آداب التلاوة', description: 'أحكام التجويد وتطبيقها' },
      ],
    },
    {
      subjectName: 'التربية الإسلامية',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'العقيدة', description: 'أركان الإيمان وأصول الدين' },
        { unit: 'الوحدة الثانية', title: 'الفقه', description: 'الوضوء والصلاة وأحكامها' },
        { unit: 'الوحدة الثالثة', title: 'الحديث النبوي', description: 'أحاديث الأحكام وشرحها' },
        { unit: 'الوحدة الرابعة', title: 'السيرة النبوية', description: 'حياة النبي ﷺ في مكة والمدينة' },
        { unit: 'الوحدة الخامسة', title: 'الأخلاق والمعاملات', description: 'الآداب الإسلامية في التعامل مع الآخرين' },
      ],
    },
    {
      subjectName: 'اللغة العربية',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'النحو: الأسماء المعربة والمبنية', description: 'إعراب الأسماء وبناءها' },
        { unit: 'الوحدة الأولى', title: 'القراءة: فهم النصوص', description: 'استخراج الأفكار الرئيسية' },
        { unit: 'الوحدة الثانية', title: 'النحو: الجملة الاسمية', description: 'المبتدأ والخبر والنواسخ' },
        { unit: 'الوحدة الثانية', title: 'الكتابة: التعبير', description: 'كتابة موضوع تعبير متكامل' },
        { unit: 'الوحدة الثالثة', title: 'البلاغة: التشبيه والاستعارة', description: 'الصور البلاغية' },
        { unit: 'الوحدة الرابعة', title: 'النحو: الأفعال', description: 'المبني للمعلوم والمجهول' },
      ],
    },
    {
      subjectName: 'اللغة الإنجليزية',
      grade: 'الصف السابع',
      topics: [
        { unit: 'Unit 1', title: 'Greetings and Introductions', description: 'Meeting people and personal info' },
        { unit: 'Unit 2', title: 'Daily Routines', description: 'Present simple tense' },
        { unit: 'Unit 3', title: 'Family and Friends', description: 'Possessives and pronouns' },
        { unit: 'Unit 4', title: 'Food and Drinks', description: 'Countable and uncountable nouns' },
        { unit: 'Unit 5', title: 'School Life', description: 'Present continuous tense' },
        { unit: 'Unit 6', title: 'Hobbies and Sports', description: 'Can/Could and preferences' },
      ],
    },
    {
      subjectName: 'الرياضيات',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'الأعداد النسبية', description: 'العمليات على الأعداد النسبية وترتيبها' },
        { unit: 'الوحدة الأولى', title: 'الجذور التربيعية والتكعيبية', description: 'حساب الجذور وتقديرها' },
        { unit: 'الوحدة الثانية', title: 'العلاقة بين المتغيرات', description: 'الدوال والتمثيل البياني' },
        { unit: 'الوحدة الثالثة', title: 'المعادلات والمتراجحات', description: 'حل المعادلات الخطية والمتراجحات' },
        { unit: 'الوحدة الرابعة', title: 'الهندسة والقياس', description: 'المساحة والحجم للأشكال الأساسية' },
        { unit: 'الوحدة الخامسة', title: 'الإحصاء والاحتمالات', description: 'تجميع البيانات وتمثيلها' },
      ],
    },
    {
      subjectName: 'العلوم',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'المادة وتركيبها', description: 'الذرة والعناصر والمركبات' },
        { unit: 'الوحدة الثانية', title: 'التفاعلات الكيميائية', description: 'أنواع التفاعلات والمعادلات' },
        { unit: 'الوحدة الثالثة', title: 'القوة والحركة', description: 'قوانين نيوتن وتطبيقاتها' },
        { unit: 'الوحدة الرابعة', title: 'الطاقة وتحولاتها', description: 'أنواع الطاقة وتحولاتها' },
        { unit: 'الوحدة الخامسة', title: 'جسم الإنسان', description: 'أجهزة الجسم ووظائفها' },
      ],
    },
    {
      subjectName: 'التاريخ',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'الحضارات القديمة', description: 'حضارة بلاد الرافدين ومصر واليمن القديم' },
        { unit: 'الوحدة الثانية', title: 'الحضارة اليمنية القديمة', description: 'مملكة سبأ وحِميَر ومعالمها' },
        { unit: 'الوحدة الثالثة', title: 'رسالة الإسلام', description: 'بعثة النبي ﷺ وانتشار الإسلام' },
      ],
    },
    {
      subjectName: 'الجغرافيا',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'مقدمة في الجغرافيا', description: 'مفهوم الجغرافيا وفروعها' },
        { unit: 'الوحدة الثانية', title: 'البيئة والموارد الطبيعية', description: 'الموارد الطبيعية وحمايتها' },
        { unit: 'الوحدة الثالثة', title: 'جغرافيا اليمن', description: 'التضاريس والمناخ والسكان' },
      ],
    },
    {
      subjectName: 'التربية الوطنية',
      grade: 'الصف السابع',
      topics: [
        { unit: 'الوحدة الأولى', title: 'حقوق الطفل وواجباته', description: 'الحقوق الأساسية للطفل في الدستور والقانون' },
        { unit: 'الوحدة الثانية', title: 'الوحدة الوطنية والانتماء', description: 'أهمية الوحدة الوطنية والولاء للوطن' },
      ],
    },

    // ════════════════════════════════════════════════════
    // الصف الثامن
    // ════════════════════════════════════════════════════
    {
      subjectName: 'القرآن الكريم',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'جزء عمّ - السور القصيرة', description: 'حفظ وتفسير سور جزء عمّ' },
        { unit: 'الوحدة الثانية', title: 'تفسير آيات مختارة', description: 'تفسير آيات من سور مكية ومدنية' },
        { unit: 'الوحدة الثالثة', title: 'أحكام التجويد المتقدمة', description: 'المد والقلقلة والإخفاء والإدغام' },
      ],
    },
    {
      subjectName: 'التربية الإسلامية',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'التوحيد', description: 'أنواع التوحيد وشروط لا إله إلا الله' },
        { unit: 'الوحدة الثانية', title: 'الفقه', description: 'الصيام والزكاة وأحكامهما' },
        { unit: 'الوحدة الثالثة', title: 'الحديث النبوي', description: 'أحاديث جامعة في الآداب والأخلاق' },
        { unit: 'الوحدة الرابعة', title: 'السيرة النبوية', description: 'الهجرة والغزوات والفتوحات' },
      ],
    },
    {
      subjectName: 'اللغة العربية',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'النحو: الجملة الفعلية', description: 'الفعل والفاعل ونائب الفاعل' },
        { unit: 'الوحدة الأولى', title: 'القراءة: النصوص الأدبية', description: 'تحليل القصائد والنثر' },
        { unit: 'الوحدة الثانية', title: 'النحو: الحال والتمييز', description: 'إعراب الحال والتمييز' },
        { unit: 'الوحدة الثالثة', title: 'البلاغة: الكناية والمجاز', description: 'الأساليب البلاغية' },
        { unit: 'الوحدة الرابعة', title: 'الكتابة: الإنشاء', description: 'أنواع الإنشاء الأدبي' },
      ],
    },
    {
      subjectName: 'اللغة الإنجليزية',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'Unit 1', title: 'Travel and Tourism', description: 'Past simple tense' },
        { unit: 'Unit 2', title: 'Health and Fitness', description: 'Should/Must and advice' },
        { unit: 'Unit 3', title: 'Technology', description: 'Present perfect tense' },
        { unit: 'Unit 4', title: 'Environment', description: 'Future tense (will/going to)' },
        { unit: 'Unit 5', title: 'Culture and Traditions', description: 'Comparatives and superlatives' },
        { unit: 'Unit 6', title: 'Career Plans', description: 'Conditional sentences (Type 1)' },
      ],
    },
    {
      subjectName: 'الرياضيات',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'الأعداد الحقيقية', description: 'العدد الكسري والأعداد غير النسبية' },
        { unit: 'الوحدة الثانية', title: 'العلاقات والدوال', description: 'أنواع الدوال وخصائصها' },
        { unit: 'الوحدة الثالثة', title: 'حل المعادلات', description: 'المعادلات من الدرجة الأولى والثانية' },
        { unit: 'الوحدة الرابعة', title: 'التحويلات الهندسية', description: 'الانعكاس والدوران والانتقال' },
        { unit: 'الوحدة الخامسة', title: 'المساحات والحجوم', description: 'مساحات وحجوم الأشكال المركبة' },
        { unit: 'الوحدة السادسة', title: 'الاحتمالات', description: 'التجارب العشوائية والاحتمالات' },
      ],
    },
    {
      subjectName: 'العلوم',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'الجدول الدوري', description: 'العناصر وخواصها الدورية' },
        { unit: 'الوحدة الثانية', title: 'الروابط الكيميائية', description: 'الأيونية والتساهمية والفلزية' },
        { unit: 'الوحدة الثالثة', title: 'الكهرباء والمغناطيسية', description: 'الدوائر الكهربائية والمغناطيس' },
        { unit: 'الوحدة الرابعة', title: 'الضوء والصوت', description: 'خواص الضوء والصوت' },
        { unit: 'الوحدة الخامسة', title: 'الوراثة', description: 'قوانين مندل والوراثة' },
      ],
    },
    {
      subjectName: 'التاريخ',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'تاريخ اليمن الحديث', description: 'تاريخ اليمن من الحكم العثماني حتى الاستقلال' },
        { unit: 'الوحدة الثانية', title: 'الثورة اليمنية', description: 'الثورة السبتمبرية وأكتوبر 1962-1967' },
        { unit: 'الوحدة الثالثة', title: 'الوحدة اليمنية', description: 'الوحدة بين الشطرين والتحديات' },
      ],
    },
    {
      subjectName: 'الجغرافيا',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'القارات والمحيطات', description: 'خصائص القارات السبع والمحيطات' },
        { unit: 'الوحدة الثانية', title: 'المناخ', description: 'أنواع المناخ والعوامل المؤثرة' },
        { unit: 'الوحدة الثالثة', title: 'السكان وال Urbanization', description: 'التوزيع السكاني والهجرة' },
      ],
    },
    {
      subjectName: 'التربية الوطنية',
      grade: 'الصف الثامن',
      topics: [
        { unit: 'الوحدة الأولى', title: 'الديمقراطية والمشاركة', description: 'مبادئ الديمقراطية والمشاركة السياسية' },
        { unit: 'الوحدة الثانية', title: 'الدستور والقوانين', description: 'أهمية الدستور وسيادة القانون' },
      ],
    },

    // ════════════════════════════════════════════════════
    // الأول الثانوي (الصف العاشر)
    // ════════════════════════════════════════════════════
    {
      subjectName: 'القرآن الكريم',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'تفسير سورة البقرة (الجزء الأول)', description: 'تفسير الآيات 1-141' },
        { unit: 'الفصل الثاني', title: 'تفسير سورة البقرة (الجزء الثاني)', description: 'تفسير الآيات 142-286' },
        { unit: 'الفصل الثالث', title: 'تفسير سور مختارة', description: 'تفسير سور آل عمران والنساء' },
      ],
    },
    {
      subjectName: 'الإيمان',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'أركان الإيمان', description: 'الإيمان بالله وملائكته وكتبه ورسله' },
        { unit: 'الفصل الثاني', title: 'القضاء والقدر', description: 'الإيمان بالقضاء والقدر خيره وشره' },
        { unit: 'الفصل الثالث', title: 'التوحيد', description: 'أنواع التوحيد وأهميته في حياة المسلم' },
      ],
    },
    {
      subjectName: 'الفقه والحديث',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'المعاملات المالية', description: 'البيع والإجارة والربا والقرض' },
        { unit: 'الفصل الثاني', title: 'الأحوال الشخصية', description: 'الزواج والطلاق والميراث' },
        { unit: 'الفصل الثالث', title: 'الأحاديث النبوية', description: 'أحاديث جامعة في المعاملات والأخلاق' },
      ],
    },
    {
      subjectName: 'السيرة النبوية',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'النبي ﷺ في مكة', description: 'البعثة النبوية والمرحلة المكية' },
        { unit: 'الفصل الثاني', title: 'الهجرة والمدينة', description: 'بناء الدولة الإسلامية في المدينة' },
        { unit: 'الفصل الثالث', title: 'الغزوات والفتوحات', description: 'غزوات الرسول ﷺ وانتشار الإسلام' },
      ],
    },
    {
      subjectName: 'اللغة العربية',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'النحو: التوابع', description: 'النعت والتوكيد والعطف والبدل' },
        { unit: 'الفصل الأول', title: 'القراءة: نصوص أدبية', description: 'تحليل نصوص من العصر الجاهلي وصدر الإسلام' },
        { unit: 'الفصل الثاني', title: 'النحو: أساليب الطلب', description: 'الأمر والنهي والاستفهام والنداء' },
        { unit: 'الفصل الثاني', title: 'الأدب: الأدب الجاهلي والإسلامي', description: 'خصائص الشعر الجاهلي ونشأة الأدب الإسلامي' },
      ],
    },
    {
      subjectName: 'اللغة الإنجليزية',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'Unit 1', title: 'Communication', description: 'Reported speech' },
        { unit: 'Unit 2', title: 'Science and Discovery', description: 'Passive voice' },
        { unit: 'Unit 3', title: 'Global Issues', description: 'Relative clauses' },
        { unit: 'Unit 4', title: 'Arts and Literature', description: 'Past perfect tense' },
        { unit: 'Unit 5', title: 'Education', description: 'Conditional sentences (Type 2&3)' },
        { unit: 'Unit 6', title: 'Future Ambitions', description: 'Wish and if only' },
      ],
    },
    {
      subjectName: 'الرياضيات',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'المجموعات والعلاقات', description: 'المجموعات والعمليات عليها' },
        { unit: 'الفصل الثاني', title: 'الدوال الحقيقية', description: 'أنواع الدوال وخصائصها' },
        { unit: 'الفصل الثالث', title: 'المتتاليات والمتسلسلات', description: 'الحسابي والهندسي' },
        { unit: 'الفصل الرابع', title: 'المصفوفات والمحددات', description: 'العمليات على المصفوفات' },
        { unit: 'الفصل الخامس', title: 'النهايات والاتصال', description: 'مفهوم النهاية والاتصال' },
        { unit: 'الفصل السادس', title: 'التفاضل', description: 'مشتقات الدوال وتطبيقاتها' },
      ],
    },
    {
      subjectName: 'الفيزياء',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'قياس الفيزياء', description: 'الكميات الفيزيائية وأدوات القياس' },
        { unit: 'الفصل الثاني', title: 'الميكانيكا', description: 'الحركة والقوة والشغل' },
        { unit: 'الفصل الثالث', title: 'الديناميكا الحرارية', description: 'الحرارة والانتقال الحراري' },
        { unit: 'الفصل الرابع', title: 'الموجات', description: 'خواص الموجات وانتشارها' },
        { unit: 'الفصل الخامس', title: 'البصريات', description: 'الانعكاس والانكسار والمرايا والعدسات' },
      ],
    },
    {
      subjectName: 'الكيمياء',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'أسس الكيمياء', description: 'المادة وتحولاتها' },
        { unit: 'الفصل الثاني', title: 'البنية الذرية', description: 'نموذج بور والإلكترونات' },
        { unit: 'الفصل الثالث', title: 'الجدول الدوري', description: 'العناصر والدورية' },
        { unit: 'الفصل الرابع', title: 'الروابط الكيميائية', description: 'أنواع الروابط' },
        { unit: 'الفصل الخامس', title: 'الكيمياء العضوية', description: 'الهيدروكربونات ومركباتها' },
      ],
    },
    {
      subjectName: 'الأحياء',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'الأساس الكيميائي للحياة', description: 'الكربوهيدرات والبروتينات والدهون' },
        { unit: 'الفصل الثاني', title: 'الخلية', description: 'تركيب الخلية ووظائف أجزائها' },
        { unit: 'الفصل الثالث', title: 'التكاثر', description: 'التكاثر الخضري والجنسي' },
        { unit: 'الفصل الرابع', title: 'الوراثة', description: 'الجينات والـ DNA وقوانين مندل' },
        { unit: 'الفصل الخامس', title: 'التشريح والفسيولوجيا', description: 'أجهزة جسم الإنسان ووظائفها' },
      ],
    },
    {
      subjectName: 'التاريخ',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'الحضارات القديمة', description: 'مصر والعراق والشام واليمن القديم' },
        { unit: 'الفصل الثاني', title: 'الحضارة الإسلامية', description: 'العصر الأموي والعباسي' },
        { unit: 'الفصل الثالث', title: 'الاستكشافات الجغرافية', description: 'اكتشاف الطرق البحرية وتأثيرها' },
        { unit: 'الفصل الرابع', title: 'تاريخ اليمن الحديث والمعاصر', description: 'من العثمانيين حتى اليوم' },
      ],
    },
    {
      subjectName: 'الجغرافيا',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'أسس الجغرافيا الطبيعية', description: 'الطقس والمناخ والبيئة' },
        { unit: 'الفصل الثاني', title: 'الموارد الطبيعية', description: 'المياه والتربة والمعادن' },
        { unit: 'الفصل الثالث', title: 'السكان والهجرة', description: 'التركيب السكاني والهجرة الداخلية والخارجية' },
        { unit: 'الفصل الرابع', title: 'جغرافيا اليمن', description: 'التضاريس والمناخ والسكان والاقتصاد' },
      ],
    },
    {
      subjectName: 'المجتمع اليمني',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'مقدمة في المجتمع اليمني', description: 'خصائص المجتمع اليمني وهويته' },
        { unit: 'الفصل الثاني', title: 'التراث والثقافة اليمنية', description: 'العادات والتقاليد والتراث المادي والمعنوي' },
        { unit: 'الفصل الثالث', title: 'القضايا الاجتماعية', description: 'التحديات المعاصرة في المجتمع اليمني' },
      ],
    },
    {
      subjectName: 'الكمبيوتر',
      grade: 'الأول الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'مقدمة في الحاسوب', description: 'مكونات الحاسوب وأنواعه' },
        { unit: 'الفصل الثاني', title: 'نظام التشغيل', description: 'أنظمة التشغيل وإدارة الملفات' },
        { unit: 'الفصل الثالث', title: 'تطبيقات الحاسوب', description: 'معالجة النصوص وجداول البيانات والعروض' },
      ],
    },

    // ════════════════════════════════════════════════════
    // الثاني الثانوي (الصف الحادي عشر - علمي)
    // ════════════════════════════════════════════════════
    {
      subjectName: 'القرآن الكريم',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'تفسير سورة آل عمران', description: 'تفسير سورة آل عمران كاملة' },
        { unit: 'الفصل الثاني', title: 'تفسير سورة النساء', description: 'تفسير سورة النساء كاملة' },
      ],
    },
    {
      subjectName: 'الإيمان',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'العقيدة الإسلامية المتقدمة', description: 'مباحث متقدمة في الإيمان والتوحيد' },
        { unit: 'الفصل الثاني', title: 'الفرق والمذاهب', description: 'معرفة الفرق والمذاهب الضالة' },
        { unit: 'الفصل الثالث', title: 'نواقض الإيمان', description: 'أسباب الردة ونواقض الإسلام' },
      ],
    },
    {
      subjectName: 'الفقه والحديث',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'الفقه المقارن', description: 'المذاهب الأربعة وأدلتها' },
        { unit: 'الفصل الثاني', title: 'المعاملات المتقدمة', description: 'الشركات والتأمين والبنوك الإسلامية' },
        { unit: 'الفصل الثالث', title: 'الأحاديث المتفق عليها', description: 'أحاديث البخاري ومسلم وشرحها' },
      ],
    },
    {
      subjectName: 'السيرة النبوية',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'السيرة النبوية دراسة تحليلية', description: 'تحليل أحداث السيرة النبوية' },
        { unit: 'الفصل الثاني', title: 'الصحابة والتابعون', description: 'سير أعلام الصحابة ودورهم' },
        { unit: 'الفصل الثالث', title: 'الدعوة الإسلامية', description: 'منهج الدعوة وأساليبها' },
      ],
    },
    {
      subjectName: 'اللغة العربية',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'النحو: المشتقات', description: 'اسم الفاعل واسم المفعول والصفة المشبهة' },
        { unit: 'الفصل الأول', title: 'القراءة: النصوص المتقدمة', description: 'تحليل نصوص من العصر العباسي والأندلسي' },
        { unit: 'الفصل الثاني', title: 'النحو: جملة المؤكد', description: 'إنّ وأخواتها' },
        { unit: 'الفصل الثاني', title: 'الأدب: الأدب الحديث', description: 'المدرسة الابتدائية والتجديدية والديوان' },
      ],
    },
    {
      subjectName: 'اللغة الإنجليزية',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'Unit 1', title: 'Media and Society', description: 'Advanced passive structures' },
        { unit: 'Unit 2', title: 'Innovation', description: 'Causative verbs' },
        { unit: 'Unit 3', title: 'Relationships', description: 'Phrasal verbs and idioms' },
        { unit: 'Unit 4', title: 'Environment', description: 'Complex sentences' },
        { unit: 'Unit 5', title: 'Achievement', description: 'Inversion and emphasis' },
        { unit: 'Unit 6', title: 'Globalization', description: 'Mixed conditionals' },
      ],
    },
    {
      subjectName: 'الرياضيات',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'التكامل', description: 'التكامل غير المحدد والتطبيقات' },
        { unit: 'الفصل الثاني', title: 'المعادلات التفاضلية', description: 'أنواع المعادلات التفاضلية وحلولها' },
        { unit: 'الفصل الثالث', title: 'المتجهات', description: 'العمليات على المتجهات في الفضاء' },
        { unit: 'الفصل الرابع', title: 'الهندسة التحليلية', description: 'المستقيم والمستوى في الفضاء' },
        { unit: 'الفصل الخامس', title: 'الدوال المثلثية', description: 'الدوال المثلثية وتطبيقاتها' },
      ],
    },
    {
      subjectName: 'الفيزياء',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'الكهرباء الساكنة', description: 'الشحنة الكهربائية والمجال الكهربائي' },
        { unit: 'الفصل الثاني', title: 'الكهرباء المتحركة', description: 'تيار مستمر وتيار متردد' },
        { unit: 'الفصل الثالث', title: 'المغناطيسية', description: 'المجال المغناطيسي والحث الكهرومغناطيسي' },
        { unit: 'الفصل الرابع', title: 'الفيزياء الحديثة', description: 'النظرية النسبية وميكانيكا الكم' },
      ],
    },
    {
      subjectName: 'الكيمياء',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'الاتزان الكيميائي', description: 'قانون Le Chatelier' },
        { unit: 'الفصل الثاني', title: 'الحسابات الكيميائية', description: 'المول والتركيز' },
        { unit: 'الفصل الثالث', title: 'الكيمياء الكهربائية', description: 'الخلايا الكهروكيميائية' },
        { unit: 'الفصل الرابع', title: 'تفاعلات الحموض والقواعد', description: 'الـ pH والمعايرة' },
      ],
    },
    {
      subjectName: 'الأحياء',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'النباتات', description: 'تركيب ووظائف الأعضاء النباتية' },
        { unit: 'الفصل الثاني', title: 'جسم الإنسان المتقدم', description: 'الأجهزة المختلفة وأمراضها' },
        { unit: 'الفصل الثالث', title: 'البيئة والتوازن', description: 'النظم البيئية والتوازن البيئي' },
        { unit: 'الفصل الرابع', title: 'التطور والوراثة المتقدمة', description: 'نظريات التطور والانتخاب الطبيعي والهندسة الوراثية' },
      ],
    },
    {
      subjectName: 'الكمبيوتر',
      grade: 'الثاني الثانوي',
      topics: [
        { unit: 'الفصل الأول', title: 'أساسيات البرمجة', description: 'مفاهيم البرمجة والخوارزميات' },
        { unit: 'الفصل الثاني', title: 'تصميم المواقع', description: 'أساسيات HTML وCSS' },
        { unit: 'الفصل الثالث', title: 'قواعد البيانات', description: 'مقدمة في قواعد البيانات وإدارتها' },
      ],
    },
  ];

  let topicsCreated = 0;
  let topicsSkipped = 0;
  for (const topicSet of topicSets) {
    const subject = await findSubject(topicSet.subjectName, topicSet.grade);
    if (!subject) {
      console.log(`  ⚠️ Subject not found: ${topicSet.subjectName} (${topicSet.grade})`);
      topicsSkipped += topicSet.topics.length;
      continue;
    }

    for (let i = 0; i < topicSet.topics.length; i++) {
      const topic = topicSet.topics[i];
      const existing = await db.curriculumTopic.findFirst({
        where: { subjectId: subject.id, grade: topicSet.grade, title: topic.title },
      });
      if (!existing) {
        await db.curriculumTopic.create({
          data: {
            subjectId: subject.id,
            grade: topicSet.grade,
            unit: topic.unit,
            title: topic.title,
            description: topic.description,
            orderIndex: i + 1,
          },
        });
        topicsCreated++;
      }
    }
    console.log(`  ✅ ${topicSet.subjectName} - ${topicSet.grade}: ${topicSet.topics.length} دروس`);
  }

  console.log(`\n📊 إجمالي الدروس المضافة: ${topicsCreated}`);
  if (topicsSkipped > 0) {
    console.log(`  ⚠️ دروس تم تخطيها (مادة غير موجودة): ${topicsSkipped}`);
  }
  console.log('✅ Clean seed completed!');
}

seed()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
