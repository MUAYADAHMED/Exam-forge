'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  BookOpen, Brain, QrCode, ScanLine, BarChart3,
  Printer, Sparkles, ArrowLeft, GraduationCap,
  CheckCircle, FileText, Layers
} from 'lucide-react';

const features = [
  { icon: Brain, title: 'إعادة صياغة ذكية بالـ AI', desc: 'إعادة صياغة الأسئلة بذكاء لتوليد نماذج متعددة ومتساوية الصعوبة', color: 'bg-purple-500' },
  { icon: QrCode, title: 'رموز QR وباركود', desc: 'كل نموذج يحتوي على رمز QR وباركود فريد للتعريف السريع', color: 'bg-blue-500' },
  { icon: ScanLine, title: 'تصحيح آلي بالذكاء الاصطناعي', desc: 'التقاط صورة ورقة الإجابة والتصحيح الفوري بدقة عالية', color: 'bg-emerald-500' },
  { icon: BarChart3, title: 'تقارير وإحصائيات شاملة', desc: 'تحليل فجوات الأداء وتقارير مفصلة لكل طالب وموضوع', color: 'bg-amber-500' },
  { icon: Printer, title: 'طباعة بتصميم وزارة التربية', desc: 'نماذج اختبارات بتصميم رسمي مطابق لمعايير وزارة التربية', color: 'bg-rose-500' },
  { icon: Sparkles, title: 'بنك أسئلة ذكي', desc: 'إدارة بنوك الأسئلة مع تصنيف حسب الموضوع والمستوى', color: 'bg-indigo-500' },
];

const steps = [
  { num: '١', icon: Layers, title: 'إنشاء بنك أسئلة', desc: 'أضف أسئلة صح وخطأ وخيارات متعددة لبنكك' },
  { num: '٢', icon: Brain, title: 'توليد النماذج', desc: 'الذكاء الاصطناعي يعيد صياغة الأسئلة لعدة نماذج متساوية' },
  { num: '٣', icon: Printer, title: 'طباعة و توزيع', desc: 'اطبع النماذج بتصميم رسمي مع QR لكل طالب' },
  { num: '٤', icon: ScanLine, title: 'مسح و تصحيح', desc: 'صوّر ورقة الإجابة وسيتم التصحيح آلياً' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-bl from-indigo-600 via-blue-600 to-indigo-800" />
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.4\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
        <div className="relative max-w-6xl mx-auto px-4 py-24 sm:py-32 text-center">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 mb-6 text-white/90 text-sm">
              <GraduationCap className="w-4 h-4" />
              نظام الاختبارات الذكي
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
              Exam Forge
            </h1>
            <p className="text-xl sm:text-2xl text-blue-100 max-w-3xl mx-auto mb-10 leading-relaxed">
              منصة متكاملة لإنشاء الاختبارات وتوليد نماذج متعددة والتصحيح الآلي بالذكاء الاصطناعي
            </p>
            <Button size="lg" onClick={() => router.push('/dashboard')} className="bg-white text-indigo-700 hover:bg-blue-50 text-lg px-8 py-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 font-bold">
                ابدأ الآن
                <ArrowLeft className="w-5 h-5 mr-2" />
              </Button>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold text-gray-900 mb-4">مميزات النظام</motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-gray-500 text-lg">أدوات متكاملة لإدارة عملية الاختبار من البداية إلى النهاية</motion.p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i}>
                <Card className="hover:shadow-lg transition-all duration-300 border-0 bg-white h-full">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 ${f.color} rounded-2xl flex items-center justify-center mb-4`}>
                      <f.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{f.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold text-gray-900 mb-4">كيف يعمل النظام؟</motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-gray-500 text-lg">أربع خطوات بسيطة للاختبار الذكي</motion.p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i} className="text-center">
                <div className="relative inline-block mb-4">
                  <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto">
                    <s.icon className="w-7 h-7 text-indigo-600" />
                  </div>
                  <span className="absolute -top-1 -left-1 w-7 h-7 bg-indigo-600 rounded-full text-white text-xs font-bold flex items-center justify-center">{s.num}</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4 bg-gradient-to-l from-indigo-600 to-blue-700">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
          {[
            { val: '376+', label: 'سؤال في البنك' },
            { val: '4', label: 'بنوك أسئلة' },
            { val: '6', label: 'اختبار جاهز' },
            { val: '30', label: 'طالب مسجل' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
              <div className="text-3xl font-bold">{s.val}</div>
              <div className="text-blue-200 text-sm mt-1">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gray-50 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">جاهز لتبدأ؟</h2>
          <p className="text-gray-500 mb-8 text-lg">انضم إلى النظام الذكي لإدارة الاختبارات وحسّن تجربة التصحيح</p>
          <Button size="lg" onClick={() => router.push('/dashboard')} className="bg-indigo-600 hover:bg-indigo-700 text-white text-lg px-8 py-6 rounded-2xl shadow-lg transition-all">
              الدخول إلى لوحة التحكم
              <ArrowLeft className="w-5 h-5 mr-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 bg-white border-t">
        <div className="max-w-6xl mx-auto text-center text-gray-400 text-sm">
          <p>© 2024 Exam Forge - نظام الاختبارات الذكي. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}
