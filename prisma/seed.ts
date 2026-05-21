import { db } from '../src/lib/db';

const GRADES = [
  'الصف السابع',
  'الصف الثامن',
  'الأول الثانوي',
  'الثاني الثانوي',
];

const SUBJECTS = [
  {
    name: 'الرياضيات',
    nameEn: 'Mathematics',
    grades: [...GRADES],
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'الأعداد النسبية', description: 'العمليات على الأعداد النسبية وترتيبها' },
        { unit: 'الوحدة الأولى', title: 'الجذور التربيعية والتكعيبية', description: 'حساب الجذور وتقديرها' },
        { unit: 'الوحدة الثانية', title: 'العلاقة بين المتغيرات', description: 'الدوال والتمثيل البياني' },
        { unit: 'الوحدة الثالثة', title: 'المعادلات والمتراجحات', description: 'حل المعادلات الخطية والمتراجحات' },
        { unit: 'الوحدة الرابعة', title: 'الهندسة والقياس', description: 'المساحة والحجم للأشكال الأساسية' },
        { unit: 'الوحدة الخامسة', title: 'الإحصاء والاحتمالات', description: 'تجميع البيانات وتمثيلها' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'الأعداد الحقيقية', description: 'العدد الكسري والأعداد غير النسبية' },
        { unit: 'الوحدة الثانية', title: 'العلاقات والدوال', description: 'أنواع الدوال وخصائصها' },
        { unit: 'الوحدة الثالثة', title: 'حل المعادلات', description: 'المعادلات من الدرجة الأولى والثانية' },
        { unit: 'الوحدة الرابعة', title: 'التحويلات الهندسية', description: 'الانعكاس والدوران والانتقال' },
        { unit: 'الوحدة الخامسة', title: 'المساحات والحجوم', description: 'مساحات وحجوم الأشكال المركبة' },
        { unit: 'الوحدة السادسة', title: 'الاحتمالات', description: 'التجارب العشوائية والاحتمالات' },
      ],
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'المجموعات والعلاقات', description: 'المجموعات والعمليات عليها' },
        { unit: 'الفصل الأول', title: 'الدوال الحقيقية', description: 'أنواع الدوال وخصائصها' },
        { unit: 'الفصل الثاني', title: 'المتتاليات والمتسلسلات', description: 'الحسابي والهندسي' },
        { unit: 'الفصل الثاني', title: 'المصفوفات والمحددات', description: 'العمليات على المصفوفات' },
        { unit: 'الفصل الثالث', title: 'النهايات والاتصال', description: 'مفهوم النهاية والاتصال' },
        { unit: 'الفصل الرابع', title: 'التفاضل', description: 'مشتقات الدوال وتطبيقاتها' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'التكامل', description: 'التكامل غير المحدد والتطبيقات' },
        { unit: 'الفصل الثاني', title: 'المعادلات التفاضلية', description: 'أنواع المعادلات التفاضلية وحلولها' },
        { unit: 'الفصل الثالث', title: 'المتجهات', description: 'العمليات على المتجهات في الفضاء' },
        { unit: 'الفصل الرابع', title: 'الهندسة التحليلية', description: 'المستقيم والمستوى في الفضاء' },
        { unit: 'الفصل الخامس', title: 'الدوال المثلثية', description: 'الدوال المثلثية وتطبيقاتها' },
      ],
    },
  },
  {
    name: 'العلوم',
    nameEn: 'Science',
    grades: ['الصف السابع', 'الصف الثامن'],
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'المادة وتركيبها', description: 'الذرة والعناصر والمركبات' },
        { unit: 'الوحدة الثانية', title: 'التفاعلات الكيميائية', description: 'أنواع التفاعلات والمعادلات' },
        { unit: 'الوحدة الثالثة', title: 'القوة والحركة', description: 'قوانين نيوتن وتطبيقاتها' },
        { unit: 'الوحدة الرابعة', title: 'الطاقة وتحولاتها', description: 'أنواع الطاقة وال conserve' },
        { unit: 'الوحدة الخامسة', title: 'جسم الإنسان', description: 'أجهزة الجسم ووظائفها' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'الجدول الدوري', description: 'العناصر وخواصها الدورية' },
        { unit: 'الوحدة الثانية', title: 'الروابط الكيميائية', description: 'الأيونية والتساهمية والفلزية' },
        { unit: 'الوحدة الثالثة', title: 'الكهرباء والمغناطيسية', description: 'الدوائر الكهربائية والمغناطيس' },
        { unit: 'الوحدة الرابعة', title: 'الضوء والصوت', description: 'خواص الضوء والصوت' },
        { unit: 'الوحدة الخامسة', title: 'الوراثة', description: 'قوانين مندل والوراثة' },
      ],
    },
  },
  {
    name: 'الفيزياء',
    nameEn: 'Physics',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'قياس الفيزياء', description: 'الكميات الفيزيائية وأدوات القياس' },
        { unit: 'الفصل الثاني', title: 'الميكانيكا', description: 'الحركة والقوة والشغل' },
        { unit: 'الفصل الثالث', title: 'الديناميكا الحرارية', description: 'الحرارة والانتقال الحراري' },
        { unit: 'الفصل الرابع', title: 'الموجات', description: 'خواص الموجات وانتشارها' },
        { unit: 'الفصل الخامس', title: 'البصريات', description: 'الانعكاس والانكسار والمرايا والعدسات' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'الكهرباء الساكنة', description: 'الشحنة الكهربائية والمجال الكهربائي' },
        { unit: 'الفصل الثاني', title: 'الكهرباء المتحركة', description: 'تيار مستمر وتيار متردد' },
        { unit: 'الفصل الثالث', title: 'المغناطيسية', description: 'المجال المغناطيسي والحث الكهرومغناطيسي' },
        { unit: 'الفصل الرابع', title: 'الفيزياء الحديثة', description: 'النظرية النسبية وميكانيكا الكم' },
      ],
    },
  },
  {
    name: 'الكيمياء',
    nameEn: 'Chemistry',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'أسس الكيمياء', description: 'المادة وتحولاتها' },
        { unit: 'الفصل الثاني', title: 'البنية الذرية', description: 'نموذج بور والإلكترونات' },
        { unit: 'الفصل الثالث', title: 'الجدول الدوري', description: 'العناصر والدورية' },
        { unit: 'الفصل الرابع', title: 'الروابط الكيميائية', description: 'أنواع الروابط' },
        { unit: 'الفصل الخامس', title: 'الكيمياء العضوية', description: 'الهيدروكربونات ومركباتها' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'الاتزان الكيميائي', description: 'قانون Le Chatelier' },
        { unit: 'الفصل الثاني', title: 'الحسابات الكيميائية', description: 'المول والتركيز' },
        { unit: 'الفصل الثالث', title: 'الكيمياء الكهربائية', description: 'الخلايا الكهروكيميائية' },
        { unit: 'الفصل الرابع', title: 'تفاعلات الحموض والقواعد', description: 'الـ pH والمعايرة' },
      ],
    },
  },
  {
    name: 'الأحياء',
    nameEn: 'Biology',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'الأساس الكيميائي للحياة', description: 'الكربوهيدرات والبروتينات والدهون' },
        { unit: 'الفصل الثاني', title: 'الخلية', description: 'تركيب الخلية ووظائف أجزائها' },
        { unit: 'الفصل الثالث', title: 'الأنسجة والأعضاء', description: 'أنواع الأنسجة في الكائنات الحية' },
        { unit: 'الفصل الرابع', title: 'التكاثر', description: 'التكاثر الخضري والجنسي' },
        { unit: 'الفصل الخامس', title: 'الوراثة', description: 'الجينات والـ DNA' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'النباتات', description: 'تركيب ووظائف الأعضاء النباتية' },
        { unit: 'الفصل الثاني', title: 'جسم الإنسان', description: 'الأجهزة المختلفة وأمراضها' },
        { unit: 'الفصل الثالث', title: 'البيئة', description: 'النظم البيئية والتوازن' },
        { unit: 'الفصل الرابع', title: 'التطور', description: 'نظريات التطور والانتخاب الطبيعي' },
      ],
    },
  },
  {
    name: 'اللغة العربية',
    nameEn: 'Arabic Language',
    grades: [...GRADES],
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'النحو: الأسماء المعربة والمبنية', description: 'إعراب الأسماء وبناءها' },
        { unit: 'الوحدة الأولى', title: 'القراءة: فهم النصوص', description: 'استخراج الأفكار الرئيسية' },
        { unit: 'الوحدة الثانية', title: 'النحو: الجملة الاسمية', description: 'المبتدأ والخبر والنواسخ' },
        { unit: 'الوحدة الثانية', title: 'الكتابة: التعبير', description: 'كتابة موضوع تعبير متكامل' },
        { unit: 'الوحدة الثالثة', title: 'البلاغة: التشبيه والاستعارة', description: 'الصور البلاغية' },
        { unit: 'الوحدة الرابعة', title: 'النحو: الأفعال', description: 'المبني للمعلوم والمجهول' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'النحو: الجملة الفعلية', description: 'الفعل والفاعل ونائب الفاعل' },
        { unit: 'الوحدة الأولى', title: 'القراءة: النصوص الأدبية', description: 'تحليل القصائد والنثر' },
        { unit: 'الوحدة الثانية', title: 'النحو: الحال والتمييز', description: 'إعراب الحال والتمييز' },
        { unit: 'الوحدة الثالثة', title: 'البلاغة: الكناية والمجاز', description: 'الأساليب البلاغية' },
        { unit: 'الوحدة الرابعة', title: 'الكتابة: الإنشاء', description: 'أنواع الإنشاء الأدبي' },
      ],
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'النحو: الإعراب والبناء', description: 'مواضع الإعراب والبناء التفصيلية' },
        { unit: 'الفصل الأول', title: 'الأدب: العصر الجاهلي', description: 'خصائص الشعر الجاهلي' },
        { unit: 'الفصل الثاني', title: 'النحو: التوابع', description: 'النعت والتوكيد والعطف والبدل' },
        { unit: 'الفصل الثاني', title: 'الأدب: صدر الإسلام والعصر الأموي', description: 'الشعر والنثر في العصرين' },
        { unit: 'الفصل الثالث', title: 'البلاغة: علم البيان', description: 'التشبيه والاستعارة والكناية' },
        { unit: 'الفصل الرابع', title: 'النحو: أساليب الطلب', description: 'الأمر والنهي والاستفهام والنداء' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'النحو: المشتقات', description: 'اسم الفاعل واسم المفعول والصفة المشبهة' },
        { unit: 'الفصل الأول', title: 'الأدب: العصر العباسي', description: 'المدرسة الابتدائية والتجديدية' },
        { unit: 'الفصل الثاني', title: 'النحو: جملة المؤكد', description: 'إنّ وأخواتها' },
        { unit: 'الفصل الثاني', title: 'الأدب: الأدب الحديث', description: 'القصيدة الحديثة والمسرحية' },
        { unit: 'الفصل الثالث', title: 'النحو: أسلوب الشرط', description: 'أدوات الشرط وأحكامها' },
        { unit: 'الفصل الرابع', title: 'البلاغة: علم المعاني', description: 'الخبر والإنشاء' },
      ],
    },
  },
  {
    name: 'اللغة الإنجليزية',
    nameEn: 'English Language',
    grades: [...GRADES],
    topics: {
      'الصف السابع': [
        { unit: 'Unit 1', title: 'Greetings and Introductions', description: 'Meeting people and personal info' },
        { unit: 'Unit 2', title: 'Daily Routines', description: 'Present simple tense' },
        { unit: 'Unit 3', title: 'Family and Friends', description: 'Possessives and pronouns' },
        { unit: 'Unit 4', title: 'Food and Drinks', description: 'Countable and uncountable nouns' },
        { unit: 'Unit 5', title: 'School Life', description: 'Present continuous tense' },
        { unit: 'Unit 6', title: 'Hobbies and Sports', description: 'Can/Could and preferences' },
      ],
      'الصف الثامن': [
        { unit: 'Unit 1', title: 'Travel and Tourism', description: 'Past simple tense' },
        { unit: 'Unit 2', title: 'Health and Fitness', description: 'Should/Must and advice' },
        { unit: 'Unit 3', title: 'Technology', description: 'Present perfect tense' },
        { unit: 'Unit 4', title: 'Environment', description: 'Future tense (will/going to)' },
        { unit: 'Unit 5', title: 'Culture and Traditions', description: 'Comparatives and superlatives' },
        { unit: 'Unit 6', title: 'Career Plans', description: 'Conditional sentences (Type 1)' },
      ],
      'الأول الثانوي': [
        { unit: 'Unit 1', title: 'Communication', description: 'Reported speech' },
        { unit: 'Unit 2', title: 'Science and Discovery', description: 'Passive voice' },
        { unit: 'Unit 3', title: 'Global Issues', description: 'Relative clauses' },
        { unit: 'Unit 4', title: 'Arts and Literature', description: 'Past perfect tense' },
        { unit: 'Unit 5', title: 'Education', description: 'Conditional sentences (Type 2&3)' },
        { unit: 'Unit 6', title: 'Future Ambitions', description: 'Wish and if only' },
      ],
      'الثاني الثانوي': [
        { unit: 'Unit 1', title: 'Media and Society', description: 'Advanced passive structures' },
        { unit: 'Unit 2', title: 'Innovation', description: 'Causative verbs' },
        { unit: 'Unit 3', title: 'Relationships', description: 'Phrasal verbs and idioms' },
        { unit: 'Unit 4', title: 'Environment', description: 'Complex sentences' },
        { unit: 'Unit 5', title: 'Achievement', description: 'Inversion and emphasis' },
        { unit: 'Unit 6', title: 'Globalization', description: 'Mixed conditionals' },
      ],
    },
  },
  {
    name: 'التربية الإسلامية',
    nameEn: 'Islamic Education',
    grades: [...GRADES],
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'القرآن الكريم', description: 'علوم القرآن وفضل تلاوته' },
        { unit: 'الوحدة الثانية', title: 'الحديث النبوي', description: 'أحاديث الأحكام وشرحها' },
        { unit: 'الوحدة الثالثة', title: 'العقيدة', description: 'أركان الإيمان وتفصيلاتها' },
        { unit: 'الوحدة الرابعة', title: 'الفقه', description: 'الوضوء والصلاة' },
        { unit: 'الوحدة الخامسة', title: 'السيرة النبوية', description: 'حياة النبي صلى الله عليه وسلم في مكة' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'تفسير سور مختارة', description: 'تفسير جزء عمّ' },
        { unit: 'الوحدة الثانية', title: 'الأحاديث النبوية', description: 'أحاديث جامعة في الآداب' },
        { unit: 'الوحدة الثالثة', title: 'التوحيد', description: 'أنواع التوحيد وشروط لا إله إلا الله' },
        { unit: 'الوحدة الرابعة', title: 'الفقه', description: 'الصيام والزكاة' },
        { unit: 'الوحدة الخامسة', title: 'السيرة', description: 'الهجرة والغزوات' },
      ],
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'علوم القرآن', description: 'أسباب النزول والناسخ والمنسوخ' },
        { unit: 'الفصل الثاني', title: 'الحديث وعلومه', description: 'مصطلح الحديث وأنواعه' },
        { unit: 'الفصل الثالث', title: 'العقيدة الإسلامية', description: 'القضاء والقدر' },
        { unit: 'الفصل الرابع', title: 'الفقه المقارن', description: 'المذاهب الأربعة وأدلتها' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'تفسير الآيات الأحكام', description: 'آيات الأحكام في القرآن' },
        { unit: 'الفصل الثاني', title: 'الحديث النبوي', description: 'الأحاديث المتفق عليها' },
        { unit: 'الفصل الثالث', title: 'الفقه', description: 'المعاملات والعقود' },
        { unit: 'الفصل الرابع', title: 'الثقافة الإسلامية', description: 'الحضارة الإسلامية وتأثيرها' },
      ],
    },
  },
  {
    name: 'الاجتماعيات',
    nameEn: 'Social Studies',
    grades: ['الصف السابع', 'الصف الثامن'],
    topics: {
      'الصف السابع': [
        { unit: 'الوحدة الأولى', title: 'التاريخ: الحضارات القديمة', description: 'حضارة بلاد الرافدين ومصر واليمن القديم' },
        { unit: 'الوحدة الثانية', title: 'الجغرافيا: المكان والسكان', description: 'توزيع السكان والعوامل المؤثرة' },
        { unit: 'الوحدة الثالثة', title: 'المواطنة والحقوق', description: 'حقوق وواجبات المواطن' },
        { unit: 'الوحدة الرابعة', title: 'التاريخ: الإسلام والمسلمين', description: 'انتشار الإسلام وتأسيس الحضارة' },
        { unit: 'الوحدة الخامسة', title: 'الجغرافيا: البيئة والموارد', description: 'الموارد الطبيعية وحمايتها' },
      ],
      'الصف الثامن': [
        { unit: 'الوحدة الأولى', title: 'التاريخ: اليمن الحديث', description: 'تاريخ اليمن المعاصر' },
        { unit: 'الوحدة الثانية', title: 'الجغرافيا: القارات', description: 'خصائص القارات السبع' },
        { unit: 'الوحدة الثالثة', title: 'التربية الوطنية', description: 'الدستور والقوانين' },
        { unit: 'الوحدة الرابعة', title: 'التاريخ: العصر الحديث', description: 'الثورات والحركات الوطنية' },
        { unit: 'الوحدة الخامسة', title: 'الجغرافيا: مناخ اليمن', description: 'الأقاليم المناخية في اليمن' },
      ],
    },
  },
  {
    name: 'التاريخ',
    nameEn: 'History',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'الحضارات القديمة', description: 'مصر والعراق والشام' },
        { unit: 'الفصل الثاني', title: 'الحضارة الإسلامية', description: 'العصر الأموي والعباسي' },
        { unit: 'الفصل الثالث', title: 'تاريخ اليمن القديم', description: 'مملكة سبأ وحِميَر' },
        { unit: 'الفصل الرابع', title: 'الاستكشافات الجغرافية', description: 'اكتشاف الطرق البحرية' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'العالم المتوسط', description: 'أوروبا في العصور الوسطى' },
        { unit: 'الفصل الثاني', title: 'النهضة الأوروبية', description: 'الإصلاح الديني والثورة العلمية' },
        { unit: 'الفصل الثالث', title: 'الاستعمار والتحرر', description: 'الحركة الوطنية في اليمن' },
        { unit: 'الفصل الرابع', title: 'العالم المعاصر', description: 'الحربان العالميتان والنظام الدولي' },
      ],
    },
  },
  {
    name: 'الجغرافيا',
    nameEn: 'Geography',
    grades: ['الأول الثانوي', 'الثاني الثانوي'],
    topics: {
      'الأول الثانوي': [
        { unit: 'الفصل الأول', title: 'أسس الجغرافيا', description: 'الطقس والمناخ والبيئة' },
        { unit: 'الفصل الثاني', title: 'السكان وال Urbanization', description: 'التركيب السكاني والتمدن' },
        { unit: 'الفصل الثالث', title: 'الموارد الطبيعية', description: 'المياه والتربة والمعادن' },
        { unit: 'الفصل الرابع', title: 'جغرافيا اليمن', description: 'التضاريس والمناخ والسكان' },
      ],
      'الثاني الثانوي': [
        { unit: 'الفصل الأول', title: 'الجغرافيا الطبيعية', description: 'الجيولوجيا والتضاريس' },
        { unit: 'الفصل الثاني', title: 'الجغرافيا البشرية', description: 'الأنشطة الاقتصادية' },
        { unit: 'الفصل الثالث', title: 'القارات', description: 'دراسة تفصيلية للقارات' },
        { unit: 'الفصل الرابع', title: 'البيئة والتنمية', description: 'التنمية المستدامة' },
      ],
    },
  },
];

const DEFAULT_GRADING_SCALE = [
  { minScore: 90, maxScore: 100, gradeLabel: 'ممتاز', gradeEn: 'Excellent', color: '#22c55e', passMark: true, orderIndex: 1 },
  { minScore: 80, maxScore: 89, gradeLabel: 'جيد جداً', gradeEn: 'Very Good', color: '#3b82f6', passMark: true, orderIndex: 2 },
  { minScore: 70, maxScore: 79, gradeLabel: 'جيد', gradeEn: 'Good', color: '#f59e0b', passMark: true, orderIndex: 3 },
  { minScore: 60, maxScore: 69, gradeLabel: 'مقبول', gradeEn: 'Pass', color: '#f97316', passMark: true, orderIndex: 4 },
  { minScore: 0, maxScore: 59, gradeLabel: 'راسب', gradeEn: 'Fail', color: '#ef4444', passMark: false, orderIndex: 5 },
];

async function seed() {
  console.log('🌱 Starting seed...');

  // Seed grading scale
  console.log('📝 Seeding grading scale...');
  for (const g of DEFAULT_GRADING_SCALE) {
    const existing = await db.gradingScale.findFirst({ where: { gradeLabel: g.gradeLabel } });
    if (!existing) {
      await db.gradingScale.create({ data: g });
    }
  }

  // Seed subjects and topics
  console.log('📚 Seeding subjects and curriculum...');
  for (const subject of SUBJECTS) {
    const existing = await db.schoolSubject.findFirst({ where: { name: subject.name } });
    let subjectRecord;
    if (!existing) {
      subjectRecord = await db.schoolSubject.create({
        data: {
          name: subject.name,
          nameEn: subject.nameEn,
          grades: JSON.stringify(subject.grades),
          isCore: true,
          orderIndex: SUBJECTS.indexOf(subject) + 1,
        },
      });
      console.log(`  ✅ Created subject: ${subject.name}`);
    } else {
      subjectRecord = existing;
      console.log(`  ⏭️ Subject exists: ${subject.name}`);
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

  // Seed default school settings
  console.log('⚙️ Seeding school settings...');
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
    }
  }

  console.log('✅ Seed completed!');
}

seed()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
