'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Shield, Clock, Filter, ChevronLeft, ChevronRight, Activity, User, FileText, Trash2, Download, Settings } from 'lucide-react';

interface LogEntry {
  id: string;
  userName: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

const actionLabels: Record<string, string> = {
  login: 'تسجيل دخول', create: 'إنشاء', update: 'تعديل', delete: 'حذف',
  export: 'تصدير', import: 'استيراد',
};

const entityLabels: Record<string, string> = {
  student: 'طالب', exam: 'اختبار', question: 'سؤال', user: 'مستخدم',
  bank: 'بنك أسئلة', result: 'نتيجة', settings: 'إعدادات',
};

const entityIcons: Record<string, any> = {
  student: User, exam: FileText, question: FileText, user: Shield,
  bank: FileText, result: FileText, settings: Settings,
};

const actionColors: Record<string, string> = {
  login: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  create: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  update: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  delete: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  export: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300',
  import: 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300',
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState('all');
  const [entityFilter, setEntityFilter] = useState('all');
  const limit = 50;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (actionFilter !== 'all') params.set('action', actionFilter);
        if (entityFilter !== 'all') params.set('entity', entityFilter);
        const res = await fetch(`/api/audit-log?${params}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setLogs(data.logs || []);
          setTotal(data.total || 0);
        }
      } catch {}
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [page, actionFilter, entityFilter]);

  const totalPages = Math.ceil(total / limit);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('ar-YE', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Activity className="w-7 h-7 text-teal-600" />
            سجل العمليات
          </h1>
          <p className="text-gray-500 mt-1">تتبع جميع العمليات والتغييرات في النظام</p>
        </div>
        <Badge variant="secondary" className="text-sm">{total} عملية مسجلة</Badge>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="نوع العملية" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع العمليات</SelectItem>
            {Object.entries(actionLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={entityFilter} onValueChange={(v) => { setEntityFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="الكيان" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الكيانات</SelectItem>
            {Object.entries(entityLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border-0 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-gray-400"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" /><p>جارٍ التحميل...</p></div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-gray-400"><Clock className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>لا توجد عمليات مسجلة</p></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 dark:bg-gray-800">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>المستخدم</TableHead>
                      <TableHead>العملية</TableHead>
                      <TableHead>الكيان</TableHead>
                      <TableHead className="hidden md:table-cell">التفاصيل</TableHead>
                      <TableHead>التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log, i) => {
                      const Icon = entityIcons[log.entity] || Activity;
                      return (
                        <TableRow key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <TableCell className="text-gray-400 text-sm">{(page - 1) * limit + i + 1}</TableCell>
                          <TableCell><div className="flex items-center gap-2"><User className="w-4 h-4 text-gray-400" /><span className="text-sm">{log.userName || 'نظام'}</span></div></TableCell>
                          <TableCell><Badge className={`text-xs ${actionColors[log.action] || 'bg-gray-100 text-gray-700'}`}>{actionLabels[log.action] || log.action}</Badge></TableCell>
                          <TableCell><div className="flex items-center gap-2"><Icon className="w-4 h-4 text-gray-400" /><span className="text-sm">{entityLabels[log.entity] || log.entity}</span></div></TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-gray-500 max-w-48 truncate">{log.details || '-'}</TableCell>
                          <TableCell className="text-xs text-gray-400 whitespace-nowrap">{formatDate(log.createdAt)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                  <p className="text-sm text-gray-500">صفحة {page} من {totalPages}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="rounded-lg"><ChevronRight className="w-4 h-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="rounded-lg"><ChevronLeft className="w-4 h-4" /></Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
