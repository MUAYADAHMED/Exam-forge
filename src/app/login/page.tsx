'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useTheme } from '@/components/theme-provider';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Eye, EyeOff, GraduationCap, Loader2, User, Shield, Sun, Moon } from 'lucide-react';
import { toast } from 'sonner';

const AUTH_KEY = 'exam-forge-user';

function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check if already logged in on mount
  useEffect(() => {
    const stored = localStorage.getItem(AUTH_KEY);
    if (stored) {
      try {
        const user = JSON.parse(stored);
        if (user && user.id) {
          window.location.replace(redirect);
          return;
        }
      } catch {
        localStorage.removeItem(AUTH_KEY);
      }
    }
  }, [redirect]);

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('أدخل اسم المستخدم وكلمة المرور');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || 'بيانات الدخول غير صحيحة');
        setLoading(false);
        return;
      }

      const data = await res.json();

      if (data.success && data.user) {
        // 1. Store user data in localStorage
        localStorage.setItem(AUTH_KEY, JSON.stringify(data.user));

        // 2. Show success toast
        toast.success('تم تسجيل الدخول بنجاح');

        // 3. Also set the exam-forge-auth cookie from client-side as backup
        document.cookie = `exam-forge-auth=1; path=/; max-age=${60 * 60 * 24 * 7}`;

        // 4. Navigate away using setTimeout to allow state to settle
        setTimeout(() => {
          window.location.href = redirect;
        }, 150);
      } else {
        toast.error('بيانات الدخول غير صحيحة');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      toast.error('حدث خطأ أثناء تسجيل الدخول');
      setLoading(false);
    }
  }, [username, password, redirect]);

  return (
    <form onSubmit={handleLogin} className="space-y-5">
      <div>
        <Label className="mb-2 block text-sm font-semibold text-gray-700">
          <User className="w-4 h-4 inline ml-2" />
          اسم المستخدم
        </Label>
        <Input
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          placeholder="أدخل اسم المستخدم"
          className="h-12 rounded-xl text-base pr-4"
          autoFocus
          dir="ltr"
          autoComplete="username"
        />
      </div>

      <div>
        <Label className="mb-2 block text-sm font-semibold text-gray-700">
          <Lock className="w-4 h-4 inline ml-2" />
          كلمة المرور
        </Label>
        <div className="relative">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="أدخل كلمة المرور"
            className="h-12 rounded-xl text-base pr-4"
            dir="ltr"
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            tabIndex={-1}
            aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Forgot password link */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => toast.info('تواصل مع مدير النظام لاستعادة كلمة المرور')}
          className="text-sm text-teal-600 dark:text-teal-400 hover:underline"
        >
          نسيت كلمة المرور؟
        </button>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-12 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 rounded-xl text-base font-bold gap-2 shadow-lg shadow-teal-200 transition-all duration-200"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            جاري التحقق...
          </>
        ) : (
          <>
            <Shield className="w-5 h-5" />
            تسجيل الدخول
          </>
        )}
      </Button>
    </form>
  );
}

function DarkModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className="fixed top-4 left-4 z-50 w-10 h-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-sm"
      aria-label={resolvedTheme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
    >
      {resolvedTheme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
    </button>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 flex items-center justify-center p-4" dir="rtl">
      <DarkModeToggle />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-200"
          >
            <GraduationCap className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-2xl font-black text-gray-900">نظام الاختبارات الذكي</h1>
          <p className="text-gray-500 mt-2">Exam Forge — سجّل دخولك للمتابعة</p>
        </div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <Card className="border-0 shadow-xl shadow-gray-200/50">
            <CardContent className="p-8">
              <Suspense
                fallback={
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
                  </div>
                }
              >
                <LoginForm />
              </Suspense>


            </CardContent>
          </Card>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-xs text-gray-400 mt-6"
        >
          Exam Forge v3.0 — نظام الاختبارات الذكي
        </motion.p>
      </motion.div>
    </div>
  );
}
