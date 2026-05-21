'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, BookOpen, FileText, Users, ScanLine,
  BarChart3, Brain, GraduationCap, ChevronRight, X, Menu, Settings, Target, LogOut, UserCog, Bot, FileBarChart,
  Bell, Clock, CheckCircle, AlertTriangle, ClipboardList, Check, Sun, Moon, Activity, Library, ListChecks,
  Mail, Package, FileBarChart2, PenTool, Award,
  ClipboardCheck, BookPlus, CalendarDays, Megaphone, Wallet, FileUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { useTheme } from '@/components/theme-provider';
import { GlobalSearch } from '@/components/global-search';

interface NavItem {
  href: string;
  icon: any;
  label: string;
  roles: string[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'الرئيسية',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'لوحة التحكم', roles: ['admin', 'teacher', 'student'] },
      { href: '/dashboard/ai-assistant', icon: Bot, label: 'المساعد الذكي', roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'المحتوى',
    items: [
      { href: '/dashboard/subjects', icon: Library, label: 'المواد الدراسية', roles: ['admin', 'teacher'] },
      { href: '/dashboard/curriculum', icon: FileUp, label: 'المناهج الدراسية', roles: ['admin', 'teacher'] },
      { href: '/dashboard/question-banks', icon: BookOpen, label: 'بنوك الأسئلة', roles: ['admin', 'teacher'] },
      { href: '/dashboard/exams', icon: FileText, label: 'الاختبارات', roles: ['admin', 'teacher'] },
      { href: '/dashboard/students', icon: Users, label: 'الطلاب', roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'إدارة المدرسة',
    items: [
      { href: '/dashboard/teachers', icon: UserCog, label: 'المعلمون', roles: ['admin'] },
      { href: '/dashboard/attendance', icon: ClipboardCheck, label: 'الحضور والغياب', roles: ['admin', 'teacher'] },
      { href: '/dashboard/grade-book', icon: BookPlus, label: 'سجل الدرجات', roles: ['admin', 'teacher'] },
      { href: '/dashboard/certificates', icon: Award, label: 'الشهادات', roles: ['admin', 'teacher'] },
      { href: '/dashboard/calendar', icon: CalendarDays, label: 'التقويم الأكاديمي', roles: ['admin', 'teacher'] },
      { href: '/dashboard/announcements', icon: Megaphone, label: 'الإعلانات', roles: ['admin'] },
      { href: '/dashboard/messaging', icon: Mail, label: 'المراسلات', roles: ['admin', 'teacher'] },
      { href: '/dashboard/fees', icon: Wallet, label: 'الرسوم الدراسية', roles: ['admin'] },
      { href: '/dashboard/homework', icon: PenTool, label: 'الواجبات المنزلية', roles: ['admin', 'teacher'] },
      { href: '/dashboard/resources', icon: Package, label: 'الموارد', roles: ['admin', 'teacher'] },
      { href: '/dashboard/parents', icon: Users, label: 'أولياء الأمور', roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'التصحيح والدرجات',
    items: [
      { href: '/dashboard/grading', icon: ScanLine, label: 'التصحيح', roles: ['admin', 'teacher'] },
      { href: '/dashboard/results', icon: BarChart3, label: 'النتائج', roles: ['admin', 'teacher', 'student'] },
      { href: '/dashboard/student-report', icon: FileBarChart, label: 'تقرير أداء الطالب', roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'التحليل',
    items: [
      { href: '/dashboard/question-stats', icon: Target, label: 'إحصائيات الأسئلة', roles: ['admin', 'teacher'] },
      { href: '/dashboard/analysis', icon: Brain, label: 'تحليل الفجوات', roles: ['admin', 'teacher'] },
      { href: '/dashboard/reports', icon: FileBarChart2, label: 'التقارير', roles: ['admin', 'teacher'] },
    ],
  },
  {
    title: 'أخرى',
    items: [
      { href: '/dashboard/audit-log', icon: Activity, label: 'سجل العمليات', roles: ['admin'] },
      { href: '/dashboard/portal', icon: GraduationCap, label: 'بوابة الطالب', roles: ['admin', 'teacher', 'student'] },
      { href: '/dashboard/users', icon: UserCog, label: 'إدارة المستخدمين', roles: ['admin'] },
      { href: '/dashboard/settings', icon: Settings, label: 'الإعدادات', roles: ['admin'] },
    ],
  },
];

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string | null;
}

const AUTH_KEY = 'exam-forge-user';
const SCHOOL_NAME_KEY = 'exam-forge-school-name';

function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const toggle = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      onClick={toggle}
      aria-label={resolvedTheme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="w-5 h-5 text-amber-400" />
      ) : (
        <Moon className="w-5 h-5 text-gray-600" />
      )}
    </Button>
  );
}

function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Silently fail
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // Silently fail
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      toast.success('تم تعليم جميع الإشعارات كمقروءة');
    } catch {
      toast.error('فشل في تحديث الإشعارات');
    }
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'info': return ClipboardList;
      case 'success': return CheckCircle;
      case 'warning': return AlertTriangle;
      default: return Bell;
    }
  };

  const typeColor = (type: string) => {
    switch (type) {
      case 'info': return 'text-blue-500 bg-blue-50 dark:text-blue-400 dark:bg-blue-950';
      case 'success': return 'text-green-500 bg-green-50 dark:text-green-400 dark:bg-green-950';
      case 'warning': return 'text-amber-500 bg-amber-50 dark:text-amber-400 dark:bg-amber-950';
      default: return 'text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800';
    }
  };

  const formatTime = (dateStr: string) => {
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
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="icon"
        className="relative rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        onClick={() => { setIsOpen(!isOpen); if (!isOpen) fetchNotifications(); }}
        aria-label="الإشعارات"
      >
        <Bell className={cn(
          'w-5 h-5',
          unreadCount > 0 ? 'text-indigo-600 dark:text-indigo-400 animate-[bellSwing_1s_ease-in-out_infinite]' : 'text-gray-600 dark:text-gray-400'
        )} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -left-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-gray-900">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div className="absolute top-full mt-2 left-0 w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-xl dark:shadow-2xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 slide-in-from-top-2">
          {/* Dropdown header */}
          <div className="flex items-center justify-between px-4 py-3 bg-indigo-50 dark:bg-indigo-950 border-b border-indigo-100 dark:border-indigo-800">
            <h3 className="font-bold text-indigo-700 dark:text-indigo-300 text-sm">الإشعارات</h3>
            {unreadCount > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-medium hover:bg-indigo-700 transition-colors"
                >
                  <Check className="w-3 h-3" />
                  تعيين الكل كمقروء
                </button>
              </div>
            )}
          </div>

          {/* Notification items */}
          <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-72 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : notifications.length > 0 ? (
              notifications.slice(0, 10).map((notification) => {
                const IconComp = typeIcon(notification.type);
                return (
                  <div
                    key={notification.id}
                    className={cn(
                      'flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer',
                      !notification.read && 'bg-indigo-50/50 dark:bg-indigo-950/30'
                    )}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5', typeColor(notification.type))}>
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 dark:text-gray-200 font-medium leading-snug">{notification.title}</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">{notification.message}</p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">{formatTime(notification.createdAt)}</p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-indigo-500 rounded-full shrink-0 mt-2" />
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">لا توجد إشعارات</p>
              </div>
            )}
          </div>

          {/* Dropdown footer */}
          <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-700 text-center">
            <button
              onClick={() => setIsOpen(false)}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
            >
              عرض جميع الإشعارات
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LogoutButton() {
  const handleLogout = async () => {
    try {
      // Clear localStorage
      localStorage.removeItem(AUTH_KEY);

      // Clear client-side cookies
      const cookiesToClear = ['exam-forge-auth', 'user_role', 'user_name'];
      for (const name of cookiesToClear) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }

      // Call server to clear httpOnly cookies
      await fetch('/api/auth', { method: 'DELETE', credentials: 'include' });

      toast.success('تم تسجيل الخروج بنجاح');
      setTimeout(() => {
        window.location.replace('/login');
      }, 200);
    } catch {
      toast.error('حدث خطأ أثناء تسجيل الخروج');
    }
  };

  return (
    <Button variant="ghost" className="w-full justify-start gap-2 rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30" onClick={handleLogout}>
      <LogOut className="w-5 h-5" />
      تسجيل الخروج
    </Button>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState('admin');
  const [userName, setUserName] = useState('مدير النظام');
  const [schoolName, setSchoolName] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  const updateTime = useCallback(() => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    setCurrentTime(`${hours}:${minutes}`);
  }, []);

  useEffect(() => {
    // Hydrating user info from browser APIs (localStorage/cookies)
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      if (stored) {
        const user = JSON.parse(stored);
        if (user?.role) setUserRole(user.role);
        if (user?.displayName) setUserName(user.displayName);
      }
    } catch {}

    // Fall back to cookies
    const cookies = document.cookie;
    const roleMatch = cookies.match(/user_role=([^;]+)/);
    const nameMatch = cookies.match(/user_name=([^;]+)/);
    if (roleMatch) setUserRole(roleMatch[1]);
    if (nameMatch) setUserName(decodeURIComponent(nameMatch[1]));

    // Read school name from localStorage
    try {
      const storedSchool = localStorage.getItem(SCHOOL_NAME_KEY);
      if (storedSchool) setSchoolName(storedSchool);
    } catch {}
  }, []);

  // Clock tick
  useEffect(() => {
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [updateTime]);

  const filteredSections = navSections
    .map(section => ({
      ...section,
      items: section.items.filter(item => item.roles.includes(userRole)),
    }))
    .filter(section => section.items.length > 0);

  const roleLabel = (r: string) => r === 'admin' ? 'مدير النظام' : r === 'teacher' ? 'معلم' : 'طالب';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-200 dark:border-gray-700">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-gray-900 dark:text-gray-100 text-lg truncate">{schoolName || 'Exam Forge'}</h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 truncate">مسبك الامتحانات</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ThemeToggle />
          <NotificationBell />
          {onClose && (
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* User info bar */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center text-xs font-bold text-indigo-600 dark:text-indigo-300 shrink-0">
            {userName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 truncate">{userName}</p>
            <p className="text-[10px] text-gray-400 dark:text-gray-500">{roleLabel(userRole)}</p>
          </div>
        </div>
      </div>

      {/* Global Search */}
      <div className="px-3 pt-3">
        <GlobalSearch />
      </div>

      {/* Navigation with section dividers */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto">
        {filteredSections.map((section, sectionIdx) => (
          <div key={section.title}>
            {sectionIdx > 0 && (
              <div className="my-2 mx-3 border-t border-gray-100 dark:border-gray-800" />
            )}
            {/* Section label */}
            <p className="px-4 pt-3 pb-1.5 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      'flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 shadow-sm border-r-4 border-indigo-600'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                    )}
                  >
                    <item.icon className={cn('w-5 h-5', isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500')} />
                    {item.label}
                    {isActive && <ChevronRight className="w-4 h-4 mr-auto text-indigo-400" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer with time display */}
      <div className="border-t border-gray-200 dark:border-gray-700">
        {/* Current time */}
        <div className="flex items-center gap-2 px-4 py-2.5 text-gray-400 dark:text-gray-500">
          <Clock className="w-4 h-4" />
          <span className="text-xs font-medium" dir="ltr">{currentTime}</span>
        </div>
        <div className="px-4 pb-4 space-y-2">
          <Link href="/">
            <Button variant="outline" className="w-full justify-start gap-2 rounded-xl" onClick={onClose}>
              العودة للرئيسية
            </Button>
          </Link>
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}

export function DashboardSidebar() {
  const [open, setOpen] = useState(false);
  const [schoolName, setSchoolName] = useState<string | null>(null);

  useEffect(() => {
    try {
      const storedSchool = localStorage.getItem(SCHOOL_NAME_KEY);
      if (storedSchool) setSchoolName(storedSchool);
    } catch {}
  }, []);

  return (
    <>
      <div className="no-print lg:hidden fixed top-0 right-0 left-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 p-0 bg-white dark:bg-gray-900">
            <SheetTitle className="sr-only">القائمة</SheetTitle>
            <SidebarContent onClose={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900 dark:text-gray-100 truncate">{schoolName || 'Exam Forge'}</span>
        </div>
        {/* Theme toggle + Notification bell in mobile header */}
        <ThemeToggle />
        <NotificationBell />
      </div>

      <aside className="no-print hidden lg:block fixed top-0 right-0 bottom-0 w-72 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 z-40">
        <SidebarContent />
      </aside>
    </>
  );
}
