'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  ClipboardCheck, CheckCircle, XCircle, Clock, ShieldCheck, Save, Users, UserCheck, UserX, Timer,
} from 'lucide-react';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];
const SECTIONS = ['أ', 'ب', 'ج'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

type StatusType = 'present' | 'absent' | 'late' | 'excused';

interface StudentForAttendance {
  id?: string;
  name: string;
  status: StatusType;
}

interface AttendanceRecord {
  id: string;
  studentId: string | null;
  studentName: string | null;
  grade: string | null;
  section: string | null;
  date: string;
  status: string;
  createdAt: string;
}

const statusConfig: Record<StatusType, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  present: { label: 'حاضر', color: 'text-green-700', bg: 'bg-green-100 border-green-300', icon: CheckCircle },
  absent: { label: 'غائب', color: 'text-red-700', bg: 'bg-red-100 border-red-300', icon: XCircle },
  late: { label: 'متأخر', color: 'text-amber-700', bg: 'bg-amber-100 border-amber-300', icon: Clock },
  excused: { label: 'معذور', color: 'text-blue-700', bg: 'bg-blue-100 border-blue-300', icon: ShieldCheck },
};

const allStatuses: StatusType[] = ['present', 'absent', 'late', 'excused'];

export default function AttendancePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [students, setStudents] = useState<StudentForAttendance[]>([]);
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchStudents = useCallback(async () => {
    if (!selectedGrade) return;
    try {
      const params = new URLSearchParams();
      if (selectedGrade) params.set('grade', selectedGrade);
      const res = await fetch(`/api/students?grade=${selectedGrade}`);
      if (res.ok) {
        const allStudents = await res.json();
        const filtered = allStudents
          .filter((s: { grade: string | null; section?: string | null }) => {
            const gradeMatch = s.grade === selectedGrade;
            const sectionMatch = !selectedSection || selectedSection === 'all' || s.section === selectedSection;
            return gradeMatch && sectionMatch;
          })
          .map((s: { id: string; name: string }) => ({
            id: s.id,
            name: s.name,
            status: 'present' as StatusType,
          }));
        setStudents(filtered);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الطلاب');
    }
  }, [selectedGrade, selectedSection]);

  const fetchExistingAttendance = useCallback(async () => {
    if (!selectedGrade || !selectedDate) return;
    try {
      const params = new URLSearchParams({ grade: selectedGrade, date: selectedDate });
      if (selectedSection && selectedSection !== 'all') params.set('section', selectedSection);
      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (res.ok) {
        const data: AttendanceRecord[] = await res.json();
        setStudents((prev) =>
          prev.map((s) => {
            const record = data.find((r) => r.studentName === s.name);
            return { ...s, status: (record?.status as StatusType) || 'present' };
          })
        );
      }
    } catch {
      // silent
    }
  }, [selectedGrade, selectedDate, selectedSection]);

  useEffect(() => {
    if (selectedGrade) {
      setLoading(true);
      fetchStudents().then(() => fetchExistingAttendance()).finally(() => setLoading(false));
    } else {
      setLoading(false);
      setStudents([]);
    }
  }, [selectedGrade, selectedDate, selectedSection, fetchStudents, fetchExistingAttendance]);

  const setStudentStatus = (index: number, status: StatusType) => {
    setStudents((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], status };
      return next;
    });
  };

  const markAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' as StatusType })));
  };

  const handleSave = async () => {
    if (students.length === 0) return toast.error('لا يوجد طلاب لتسجيل حضورهم');
    setSaving(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id || null,
        studentName: s.name,
        grade: selectedGrade,
        section: selectedSection === 'all' ? null : selectedSection || null,
        date: selectedDate,
        status: s.status,
      }));
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(records),
      });
      if (res.ok) {
        toast.success(`تم حفظ حضور ${students.length} طالب بنجاح`);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في حفظ الحضور');
      }
    } catch {
      toast.error('حدث خطأ أثناء حفظ الحضور');
    } finally {
      setSaving(false);
    }
  };

  const presentCount = students.filter((s) => s.status === 'present').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const lateCount = students.filter((s) => s.status === 'late').length;
  const excusedCount = students.filter((s) => s.status === 'excused').length;
  const attendanceRate = students.length > 0
    ? Math.round(((presentCount + lateCount) / students.length) * 100)
    : 0;

  const statCards = [
    {
      label: 'الحاضرون',
      value: presentCount,
      icon: UserCheck,
      gradient: 'from-green-500 to-green-600',
      lightColor: 'text-green-100',
    },
    {
      label: 'الغائبون',
      value: absentCount,
      icon: UserX,
      gradient: 'from-red-500 to-red-600',
      lightColor: 'text-red-100',
    },
    {
      label: 'المتأخرون',
      value: lateCount,
      icon: Timer,
      gradient: 'from-amber-500 to-amber-600',
      lightColor: 'text-amber-100',
    },
    {
      label: 'نسبة الحضور',
      value: `${attendanceRate}%`,
      icon: ClipboardCheck,
      gradient: 'from-indigo-500 to-indigo-600',
      lightColor: 'text-indigo-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div variants={itemVariants} initial="hidden" animate="show">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardCheck className="w-7 h-7 text-indigo-600" />
          الحضور والغياب
        </h1>
        <p className="text-gray-500 mt-1 text-sm">تسجيل ومتابعة حضور الطلاب وغيابهم يومياً</p>
      </motion.div>

      {/* Filters + Save */}
      <motion.div variants={itemVariants} initial="hidden" animate="show">
        <Card className="border-0 shadow-sm rounded-xl">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <Label className="text-xs text-gray-500 mb-1 block">الصف</Label>
                <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="اختر الصف" /></SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 w-full">
                <Label className="text-xs text-gray-500 mb-1 block">الفصل</Label>
                <Select value={selectedSection} onValueChange={setSelectedSection}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="جميع الفصول" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الفصول</SelectItem>
                    {SECTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 w-full">
                <Label className="text-xs text-gray-500 mb-1 block">التاريخ</Label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs whitespace-nowrap"
                  onClick={markAllPresent}
                  disabled={students.length === 0}
                >
                  تحضير الجميع
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving || students.length === 0}
                  className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'جارٍ الحفظ...' : 'حفظ الحضور'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Cards */}
      {selectedGrade && students.length > 0 && (
        <motion.div
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div key={card.label} variants={itemVariants}>
                <Card className={`border-0 bg-gradient-to-br ${card.gradient} text-white shadow-md rounded-xl`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className={`${card.lightColor} text-xs`}>{card.label}</p>
                        <p className="text-2xl font-bold">{card.value}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Main Content */}
      {!selectedGrade ? (
        <motion.div variants={itemVariants} initial="hidden" animate="show">
          <Card className="border-0 shadow-sm rounded-xl p-12 text-center">
            <ClipboardCheck className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">اختر صفاً لتسجيل الحضور</h3>
            <p className="text-sm text-gray-400 mt-1">اختر الصف والتاريخ ثم ابدأ بتسجيل الحضور</p>
          </Card>
        </motion.div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <motion.div variants={itemVariants} initial="hidden" animate="show">
          <Card className="border-0 shadow-sm rounded-xl p-12 text-center">
            <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">لا يوجد طلاب في هذا الصف</h3>
            <p className="text-sm text-gray-400 mt-1">أضف طلاب أولاً من صفحة إدارة الطلاب</p>
          </Card>
        </motion.div>
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <Card className="border-0 shadow-sm rounded-xl overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-indigo-50/80 hover:bg-indigo-50/80">
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>اسم الطالب</TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                      <TableHead className="text-center">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student, index) => {
                      const cfg = statusConfig[student.status];
                      const StatusIcon = cfg.icon;
                      return (
                        <motion.tr
                          key={student.id || index}
                          variants={itemVariants}
                          className="group hover:bg-gray-50/50 border-b transition-colors"
                        >
                          <TableCell className="text-center font-medium text-gray-500">
                            {index + 1}
                          </TableCell>
                          <TableCell className="font-medium">{student.name}</TableCell>
                          <TableCell className="text-center">
                            <Badge
                              className={`text-xs px-3 py-1 rounded-lg cursor-pointer transition-all ${cfg.bg} ${cfg.color} border`}
                              onClick={() => {
                                const currentIdx = allStatuses.indexOf(student.status);
                                const nextIdx = (currentIdx + 1) % allStatuses.length;
                                setStudentStatus(index, allStatuses[nextIdx]);
                              }}
                            >
                              <StatusIcon className="w-3.5 h-3.5 ml-1" />
                              {cfg.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              {allStatuses.map((st) => {
                                const sc = statusConfig[st];
                                const StIcon = sc.icon;
                                const isActive = student.status === st;
                                return (
                                  <button
                                    key={st}
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                      isActive
                                        ? `${sc.bg} ${sc.color} border shadow-sm scale-110`
                                        : 'bg-gray-100 text-gray-400 hover:bg-gray-200 border border-transparent'
                                    }`}
                                    onClick={() => setStudentStatus(index, st)}
                                    title={sc.label}
                                  >
                                    <StIcon className="w-4 h-4" />
                                  </button>
                                );
                              })}
                            </div>
                          </TableCell>
                        </motion.tr>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
