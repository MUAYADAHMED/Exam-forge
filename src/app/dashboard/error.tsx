'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw, Home, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Dashboard Error]', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6" dir="rtl">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Icon */}
        <div className="mx-auto w-20 h-20 bg-red-100 dark:bg-red-950/50 rounded-3xl flex items-center justify-center shadow-lg shadow-red-100 dark:shadow-red-950/30">
          <AlertTriangle className="w-10 h-10 text-red-500" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            حدث خطأ غير متوقع
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
            عذراً، حدث خطأ أثناء تحميل هذه الصفحة.
            <br />
            يمكنك إعادة المحاولة أو العودة للوحة التحكم.
          </p>
        </div>

        {/* Error details (development only) */}
        {process.env.NODE_ENV === 'development' && error.message && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4 text-right">
            <p className="text-xs font-mono text-red-600 dark:text-red-400 break-words">
              {error.message}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <Button
            onClick={reset}
            className="gap-2 rounded-xl bg-red-600 hover:bg-red-700"
          >
            <RotateCcw className="w-4 h-4" />
            إعادة المحاولة
          </Button>
          <Button
            variant="outline"
            onClick={() => (window.location.href = '/dashboard')}
            className="gap-2 rounded-xl"
          >
            <Home className="w-4 h-4" />
            لوحة التحكم
          </Button>
        </div>

        {/* Back link */}
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors mx-auto"
        >
          <ArrowRight className="w-4 h-4" />
          العودة للصفحة السابقة
        </button>
      </div>
    </div>
  );
}
