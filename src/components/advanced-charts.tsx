'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar,
  Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

const performanceTrend = [
  { month: 'سبتمبر', avg: 72, highest: 95, lowest: 45 },
  { month: 'أكتوبر', avg: 68, highest: 92, lowest: 40 },
  { month: 'نوفمبر', avg: 75, highest: 98, lowest: 50 },
  { month: 'ديسمبر', avg: 80, highest: 100, lowest: 55 },
  { month: 'يناير', avg: 77, highest: 96, lowest: 48 },
  { month: 'فبراير', avg: 82, highest: 99, lowest: 58 },
];

const gradeDistribution = [
  { name: 'ممتاز', value: 25, color: '#10b981' },
  { name: 'جيد جداً', value: 35, color: '#3b82f6' },
  { name: 'جيد', value: 20, color: '#f59e0b' },
  { name: 'مقبول', value: 12, color: '#8b5cf6' },
  { name: 'راسب', value: 8, color: '#ef4444' },
];

const subjectComparison = [
  { subject: 'الرياضيات', avg: 78, students: 45 },
  { subject: 'العلوم', avg: 82, students: 45 },
  { subject: 'اللغة العربية', avg: 85, students: 45 },
  { subject: 'اللغة الإنجليزية', avg: 70, students: 45 },
  { subject: 'التربية الإسلامية', avg: 88, students: 45 },
];

const classRadar = [
  { subject: 'رياضيات', 'الصف السابع': 78, 'الصف الثامن': 72 },
  { subject: 'علوم', 'الصف السابع': 82, 'الصف الثامن': 75 },
  { subject: 'عربي', 'الصف السابع': 85, 'الصف الثامن': 80 },
  { subject: 'إنجليزي', 'الصف السابع': 70, 'الصف الثامن': 68 },
  { subject: 'إسلامية', 'الصف السابع': 88, 'الصف الثامن': 85 },
];

export default function AdvancedCharts() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center">
          <span className="text-lg">📊</span>
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">تحليلات متقدمة</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">رسوم بيانية تفصيلية لأداء الطلاب</p>
        </div>
      </div>

      {/* Row 1: Line + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Trend Line Chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">اتجاه الأداء الشهري</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={performanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                <Legend />
                <Line type="monotone" dataKey="avg" name="المتوسط" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="highest" name="الأعلى" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="lowest" name="الأدنى" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Grade Distribution Pie Chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">توزيع التقديرات</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={gradeDistribution}
                  cx="50%"
                  cy="45%"
                  outerRadius={90}
                  innerRadius={50}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {gradeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Bar + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject Comparison Bar Chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">مقارنة أداء المواد</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectComparison} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="subject" width={100} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="avg" name="المتوسط" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Class Comparison Radar Chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">مقارنة أداء الصفوف</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={classRadar}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="الصف السابع" dataKey="الصف السابع" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                <Radar name="الصف الثامن" dataKey="الصف الثامن" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
