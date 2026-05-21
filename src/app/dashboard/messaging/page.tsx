'use client';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Mail, Send, Plus, Trash2, Search, Inbox, ArrowRight, Clock,
  AlertCircle, AlertTriangle, Check, User, Users, GraduationCap, Layers,
  RefreshCw, MailOpen, MailX, ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';

const GRADES = ['الصف السابع', 'الصف الثامن', 'الأول الثانوي', 'الثاني الثانوي'];

const PRIORITY_CONFIG = [
  { value: 'normal', label: 'عادي', color: 'bg-gray-100 text-gray-700 border-gray-200', icon: Mail },
  { value: 'important', label: 'مهم', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: AlertTriangle },
  { value: 'urgent', label: 'عاجل', color: 'bg-red-100 text-red-700 border-red-200', icon: AlertCircle },
];

const RECIPIENT_TYPES = [
  { value: 'all', label: 'الجميع', icon: Users, description: 'جميع المستخدمين' },
  { value: 'grade', label: 'صف دراسي', icon: GraduationCap, description: 'طلاب صف معين' },
  { value: 'section', label: 'شعبة', icon: Layers, description: 'طلاب شعبة معينة' },
  { value: 'individual', label: 'فرد', icon: User, description: 'مستخدم محدد' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientType: string;
  recipientId: string | null;
  recipientName: string | null;
  subject: string;
  content: string;
  priority: string;
  isRead: boolean;
  isReadByUser?: boolean;
  readBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UserInfo {
  userId: string;
  username: string;
  displayName: string;
  role: string;
}

interface ClassSection {
  id: string;
  name: string;
  grade: string;
}

interface Student {
  id: string;
  name: string;
  grade: string | null;
}

interface Teacher {
  id: string;
  name: string;
}

function getPriorityConfig(priority: string) {
  return PRIORITY_CONFIG.find((p) => p.value === priority) || PRIORITY_CONFIG[0];
}

function getRelativeTime(dateStr: string) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    if (diffDays < 7) return `منذ ${diffDays} يوم`;
    return date.toLocaleDateString('ar-SA');
  } catch {
    return '';
  }
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getRecipientLabel(msg: Message) {
  switch (msg.recipientType) {
    case 'all': return 'الجميع';
    case 'grade': return msg.recipientName || msg.recipientId || '';
    case 'section': return msg.recipientName || msg.recipientId || '';
    case 'individual': return msg.recipientName || msg.recipientId || '';
    default: return '';
  }
}

export default function MessagingPage() {
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [activeTab, setActiveTab] = useState('inbox');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Compose form state
  const [form, setForm] = useState({
    subject: '',
    content: '',
    recipientType: 'all',
    recipientId: '',
    recipientName: '',
    priority: 'normal',
  });

  // Data for recipient selection
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [individualSearch, setIndividualSearch] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Get current user on mount
  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const user = await res.json();
          setCurrentUser(user);
        }
      } catch {
        // Fallback: try localStorage
        try {
          const stored = localStorage.getItem('exam-forge-user');
          if (stored) {
            setCurrentUser(JSON.parse(stored));
          }
        } catch {}
      }
    }
    fetchUser();
  }, []);

  // Fetch sections and students for compose
  useEffect(() => {
    async function fetchData() {
      try {
        const [sectionsRes, studentsRes, teachersRes] = await Promise.all([
          fetch('/api/settings/classes'),
          fetch('/api/students?limit=500'),
          fetch('/api/teachers'),
        ]);
        if (sectionsRes.ok) {
          const data = await sectionsRes.json();
          setSections(Array.isArray(data) ? data : data.sections || []);
        }
        if (studentsRes.ok) {
          const data = await studentsRes.json();
          setStudents(Array.isArray(data) ? data : data.students || []);
        }
        if (teachersRes.ok) {
          const data = await teachersRes.json();
          setTeachers(Array.isArray(data) ? data : data.teachers || []);
        }
      } catch {
        // Silently fail
      }
    }
    fetchData();
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    try {
      const filter = activeTab === 'sent' ? 'sent' : 'inbox';
      const res = await fetch(`/api/messages?filter=${filter}&page=${page}&limit=20`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل الرسائل');
    }
    setLoading(false);
    setLastRefresh(new Date());
  }, [activeTab, page]);

  useEffect(() => {
    fetchMessages().then(() => setLoading(false));
  }, [fetchMessages]);

  // Polling: refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Reset page when tab changes
  useEffect(() => {
    setPage(1);
    setLoading(true);
  }, [activeTab]);

  const filteredMessages = useMemo(() => {
    if (!searchQuery) return messages;
    const q = searchQuery.toLowerCase();
    return messages.filter(
      (m) =>
        m.subject.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        (m.recipientName && m.recipientName.toLowerCase().includes(q))
    );
  }, [messages, searchQuery]);

  const stats = useMemo(() => {
    const inbox = activeTab === 'inbox' ? messages : [];
    const unread = inbox.filter((m) => !m.isReadByUser).length;
    const important = messages.filter((m) => m.priority === 'important').length;
    const urgent = messages.filter((m) => m.priority === 'urgent').length;
    return { total: messages.length, unread, important, urgent };
  }, [messages, activeTab]);

  const resetForm = () => {
    setForm({
      subject: '',
      content: '',
      recipientType: 'all',
      recipientId: '',
      recipientName: '',
      priority: 'normal',
    });
    setIndividualSearch('');
  };

  const handleSend = async () => {
    if (!form.subject.trim() || !form.content.trim()) {
      return toast.error('الموضوع والمحتوى مطلوبان');
    }
    if (form.recipientType !== 'all' && !form.recipientId) {
      return toast.error('يجب تحديد المستقبل');
    }
    setSaving(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success('تم إرسال الرسالة بنجاح');
        setComposeOpen(false);
        resetForm();
        fetchMessages();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'فشل في إرسال الرسالة');
      }
    } catch {
      toast.error('حدث خطأ أثناء إرسال الرسالة');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (msg: Message, read: boolean) => {
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: read ? 'markRead' : 'markUnread' }),
      });
      if (res.ok) {
        toast.success(read ? 'تم تعليم الرسالة كمقروءة' : 'تم تعليم الرسالة كغير مقروءة');
        fetchMessages();
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/messages/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الرسالة');
        setSelectedMessage(null);
        fetchMessages();
      } else {
        toast.error('فشل في حذف الرسالة');
      }
    } catch {
      toast.error('حدث خطأ');
    }
  };

  // Filtered individuals for search
  const filteredIndividuals = useMemo(() => {
    const allPeople = [
      ...teachers.map((t) => ({ id: t.id, name: t.name, type: 'teacher' as const })),
      ...students.map((s) => ({ id: s.id, name: s.name, type: 'student' as const })),
    ];
    if (!individualSearch) return allPeople.slice(0, 20);
    const q = individualSearch.toLowerCase();
    return allPeople.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 20);
  }, [teachers, students, individualSearch]);

  // Filtered sections by grade
  const filteredSections = useMemo(() => {
    if (form.recipientType === 'grade' && form.recipientId) {
      return sections.filter((s) => s.grade === form.recipientId);
    }
    return sections;
  }, [sections, form.recipientType, form.recipientId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-7 h-7 text-teal-600" />
            المراسلات
          </h1>
          <p className="text-gray-500 mt-1 text-sm">إدارة الرسائل والمراسلات بين المستخدمين</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-xl"
            onClick={() => { fetchMessages(); toast.success('تم تحديث الرسائل'); }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            تحديث
          </Button>
          <Dialog open={composeOpen} onOpenChange={(open) => { setComposeOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl gap-2 shadow-md shadow-teal-200">
                <Plus className="w-4 h-4" />
                رسالة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Send className="w-5 h-5 text-teal-600" />
                  رسالة جديدة
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                {/* Recipient Type */}
                <div>
                  <Label className="text-sm font-semibold">إلى *</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    {RECIPIENT_TYPES.map((rt) => {
                      const Icon = rt.icon;
                      const isActive = form.recipientType === rt.value;
                      return (
                        <button
                          key={rt.value}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, recipientType: rt.value, recipientId: '', recipientName: '' }))}
                          className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-200 text-center ${
                            isActive
                              ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm'
                              : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="text-xs font-medium">{rt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Recipient Selection based on type */}
                {form.recipientType === 'grade' && (
                  <div>
                    <Label>الصف الدراسي *</Label>
                    <Select
                      value={form.recipientId}
                      onValueChange={(v) => {
                        setForm((p) => ({ ...p, recipientId: v, recipientName: v }));
                      }}
                    >
                      <SelectTrigger className="mt-1 rounded-xl">
                        <SelectValue placeholder="اختر الصف" />
                      </SelectTrigger>
                      <SelectContent>
                        {GRADES.map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {form.recipientType === 'section' && (
                  <div className="space-y-3">
                    <div>
                      <Label>الصف الدراسي</Label>
                      <Select
                        value={form.recipientId?.split('::')[0] || ''}
                        onValueChange={(v) => {
                          setForm((p) => ({ ...p, recipientId: '', recipientName: '' }));
                          // Store grade prefix temporarily
                          setForm((p) => ({ ...p, _gradeFilter: v } as any));
                        }}
                      >
                        <SelectTrigger className="mt-1 rounded-xl">
                          <SelectValue placeholder="اختر الصف أولاً" />
                        </SelectTrigger>
                        <SelectContent>
                          {GRADES.map((g) => (
                            <SelectItem key={g} value={g}>{g}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>الشعبة *</Label>
                      <Select
                        value={form.recipientId}
                        onValueChange={(v) => {
                          const section = sections.find((s) => s.id === v);
                          setForm((p) => ({
                            ...p,
                            recipientId: v,
                            recipientName: section ? `${section.grade} - ${section.name}` : v,
                          }));
                        }}
                      >
                        <SelectTrigger className="mt-1 rounded-xl">
                          <SelectValue placeholder="اختر الشعبة" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredSections.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.grade} - {s.name}
                            </SelectItem>
                          ))}
                          {filteredSections.length === 0 && (
                            <SelectItem value="_none" disabled>لا توجد شعب - اختر الصف أولاً</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {form.recipientType === 'individual' && (
                  <div>
                    <Label>المستلم *</Label>
                    <div className="relative mt-1">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        value={individualSearch}
                        onChange={(e) => setIndividualSearch(e.target.value)}
                        placeholder="ابحث عن معلم أو طالب..."
                        className="pr-9 rounded-xl"
                      />
                    </div>
                    {individualSearch && (
                      <div className="mt-2 border rounded-xl max-h-48 overflow-y-auto bg-white shadow-lg">
                        {filteredIndividuals.length === 0 ? (
                          <div className="p-4 text-center text-sm text-gray-400">لا توجد نتائج</div>
                        ) : (
                          filteredIndividuals.map((p) => (
                            <button
                              key={`${p.type}-${p.id}`}
                              type="button"
                              className={`w-full text-right px-4 py-2.5 hover:bg-teal-50 transition-colors flex items-center gap-3 text-sm ${
                                form.recipientId === p.id ? 'bg-teal-50 text-teal-700' : 'text-gray-700'
                              }`}
                              onClick={() => {
                                setForm((prev) => ({ ...prev, recipientId: p.id, recipientName: p.name }));
                                setIndividualSearch('');
                              }}
                            >
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                                p.type === 'teacher' ? 'bg-indigo-500' : 'bg-emerald-500'
                              }`}>
                                {p.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium">{p.name}</p>
                                <p className="text-[10px] text-gray-400">
                                  {p.type === 'teacher' ? 'معلم' : 'طالب'}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                    {form.recipientId && form.recipientName && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-teal-700 bg-teal-50 px-3 py-2 rounded-xl">
                        <User className="w-4 h-4" />
                        <span>{form.recipientName}</span>
                        <button
                          type="button"
                          className="mr-auto text-gray-400 hover:text-red-500"
                          onClick={() => setForm((p) => ({ ...p, recipientId: '', recipientName: '' }))}
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Priority */}
                <div>
                  <Label>الأولوية</Label>
                  <div className="flex gap-2 mt-2">
                    {PRIORITY_CONFIG.map((p) => {
                      const Icon = p.icon;
                      const isActive = form.priority === p.value;
                      return (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, priority: p.value }))}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                            isActive ? `${p.color} border-current shadow-sm` : 'border-gray-200 text-gray-500 hover:border-gray-300'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <Label>الموضوع *</Label>
                  <Input
                    value={form.subject}
                    onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="موضوع الرسالة"
                    className="mt-1 rounded-xl"
                  />
                </div>

                {/* Content */}
                <div>
                  <Label>المحتوى *</Label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                    rows={6}
                    placeholder="اكتب رسالتك هنا..."
                    className="mt-1 rounded-xl"
                  />
                </div>

                {/* Send button */}
                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={handleSend}
                    disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 rounded-xl gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {saving ? 'جارٍ الإرسال...' : 'إرسال الرسالة'}
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => { setComposeOpen(false); resetForm(); }}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><Mail className="w-5 h-5" /></div>
              <div>
                <p className="text-teal-100 text-xs">إجمالي الرسائل</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><MailX className="w-5 h-5" /></div>
              <div>
                <p className="text-amber-100 text-xs">غير مقروءة</p>
                <p className="text-2xl font-bold">{stats.unread}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><AlertTriangle className="w-5 h-5" /></div>
              <div>
                <p className="text-orange-100 text-xs">مهمة</p>
                <p className="text-2xl font-bold">{stats.important}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl"><AlertCircle className="w-5 h-5" /></div>
              <div>
                <p className="text-red-100 text-xs">عاجلة</p>
                <p className="text-2xl font-bold">{stats.urgent}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content: Tabs + Search + Messages */}
      <motion.div variants={itemVariants}>
        <Card className="border-0 rounded-xl bg-white shadow-sm overflow-hidden">
          <CardContent className="p-0">
            {/* Tabs + Search Header */}
            <div className="p-4 border-b border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-auto">
                  <TabsList className="bg-gray-100 rounded-xl">
                    <TabsTrigger value="inbox" className="rounded-lg gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                      <Inbox className="w-4 h-4" />
                      الوارد
                      {stats.unread > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                          {stats.unread}
                        </span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="sent" className="rounded-lg gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                      <Send className="w-4 h-4" />
                      المرسل
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  آخر تحديث: {getRelativeTime(lastRefresh.toISOString())}
                </div>
              </div>
              <div className="relative max-w-sm">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="البحث في الرسائل..."
                  className="pr-9 rounded-xl"
                />
              </div>
            </div>

            {/* Messages List */}
            <div className="divide-y divide-gray-50">
              <AnimatePresence mode="popLayout">
                {filteredMessages.length === 0 ? (
                  <motion.div variants={itemVariants} className="p-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 bg-gray-100 rounded-2xl">
                        <Mail className="w-12 h-12 text-gray-300" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-500">لا توجد رسائل</h3>
                        <p className="text-sm text-gray-400 mt-1">
                          {activeTab === 'inbox' ? 'صندوق الوارد فارغ' : 'لم يتم إرسال رسائل بعد'}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  filteredMessages.map((msg) => {
                    const priorityCfg = getPriorityConfig(msg.priority);
                    const PriorityIcon = priorityCfg.icon;
                    const isInbox = activeTab === 'inbox';
                    const isUnread = isInbox && !msg.isReadByUser;

                    return (
                      <motion.div
                        key={msg.id}
                        variants={itemVariants}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`group cursor-pointer transition-colors duration-150 ${
                          isUnread ? 'bg-teal-50/50' : 'hover:bg-gray-50'
                        } ${selectedMessage?.id === msg.id ? 'bg-teal-50' : ''}`}
                        onClick={async () => {
                          setSelectedMessage(msg);
                          if (isUnread) {
                            handleMarkRead(msg, true);
                          }
                        }}
                      >
                        <div className="px-4 sm:px-6 py-4">
                          <div className="flex items-start gap-3">
                            {/* Unread indicator */}
                            <div className="pt-1.5 shrink-0">
                              {isUnread ? (
                                <div className="w-2.5 h-2.5 bg-teal-500 rounded-full" />
                              ) : (
                                <div className="w-2.5 h-2.5 bg-gray-200 rounded-full" />
                              )}
                            </div>

                            {/* Avatar */}
                            <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                              {(isInbox ? msg.senderName : msg.recipientName || 'ج')?.charAt(0)}
                            </div>

                            {/* Message content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-sm ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700'} truncate`}>
                                  {isInbox ? msg.senderName : getRecipientLabel(msg)}
                                </span>
                                {msg.priority !== 'normal' && (
                                  <Badge className={`${priorityCfg.color} text-[10px] border font-medium`}>
                                    <PriorityIcon className="w-3 h-3 ml-0.5" />
                                    {priorityCfg.label}
                                  </Badge>
                                )}
                                {isInbox && msg.recipientType === 'all' && (
                                  <Badge variant="outline" className="text-[10px]">جميع</Badge>
                                )}
                                {isInbox && msg.recipientType === 'grade' && (
                                  <Badge variant="outline" className="text-[10px]">{msg.recipientId}</Badge>
                                )}
                                {isInbox && msg.recipientType === 'section' && (
                                  <Badge variant="outline" className="text-[10px]">{msg.recipientName}</Badge>
                                )}
                              </div>
                              <p className={`text-sm truncate ${isUnread ? 'text-gray-800 font-semibold' : 'text-gray-600'}`}>
                                {msg.subject}
                              </p>
                              <p className="text-xs text-gray-400 truncate mt-0.5">
                                {msg.content.substring(0, 100)}
                              </p>
                            </div>

                            {/* Time + Actions */}
                            <div className="shrink-0 flex flex-col items-end gap-1.5">
                              <span className="text-[11px] text-gray-400 whitespace-nowrap">
                                {getRelativeTime(msg.createdAt)}
                              </span>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {isInbox && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="w-7 h-7 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMarkRead(msg, !msg.isReadByUser);
                                    }}
                                    title={msg.isReadByUser ? 'تعليم كغير مقروء' : 'تعليم كمقروء'}
                                  >
                                    {msg.isReadByUser ? <MailOpen className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
                                  </Button>
                                )}
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="w-7 h-7 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent dir="rtl">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>حذف الرسالة؟</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        سيتم حذف الرسالة نهائياً. لا يمكن التراجع عن هذا الإجراء.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDelete(msg.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  السابق
                </Button>
                <span className="text-sm text-gray-500">
                  {page} من {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  التالي
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Message Detail Dialog */}
      <Dialog open={!!selectedMessage} onOpenChange={(open) => { if (!open) setSelectedMessage(null); }}>
        <DialogContent dir="rtl" className="max-w-lg">
          {selectedMessage && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  {selectedMessage.subject}
                  {(() => {
                    const cfg = getPriorityConfig(selectedMessage.priority);
                    const Icon = cfg.icon;
                    return selectedMessage.priority !== 'normal' ? (
                      <Badge className={`${cfg.color} text-[10px] border font-medium`}>
                        <Icon className="w-3 h-3 ml-0.5" />
                        {cfg.label}
                      </Badge>
                    ) : null;
                  })()}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="flex items-center gap-3 pb-3 border-b">
                  <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">
                    {selectedMessage.senderName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{selectedMessage.senderName}</p>
                    <p className="text-xs text-gray-400">
                      {selectedMessage.senderRole === 'admin' ? 'مدير النظام' : 'معلم'}
                      {' • '}
                      {formatDate(selectedMessage.createdAt)}
                    </p>
                  </div>
                  <div className="mr-auto">
                    <Badge variant="outline" className="text-[10px]">
                      إلى: {getRecipientLabel(selectedMessage)}
                    </Badge>
                  </div>
                </div>
                <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                  {selectedMessage.content}
                </div>
                <div className="flex items-center gap-2 pt-3 border-t">
                  <span className="text-xs text-gray-400">{formatDate(selectedMessage.createdAt)}</span>
                  <span className="text-xs text-gray-300">•</span>
                  <span className="text-xs text-gray-400">{getRelativeTime(selectedMessage.createdAt)}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
