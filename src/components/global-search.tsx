'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Users, FileText, BookOpen, GraduationCap, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SearchResult {
  type: 'student' | 'exam' | 'bank' | 'result';
  title: string;
  subtitle: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  const search = useCallback(async (q: string) => {
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setLoading(true);
    try {
      const allResults: SearchResult[] = [];

      // Search students
      const studentsRes = await fetch('/api/students');
      if (studentsRes.ok) {
        const students = await studentsRes.json();
        const filtered = (Array.isArray(students) ? students : [])
          .filter((s: any) => s.name?.includes(q) || s.studentId?.includes(q))
          .slice(0, 5);
        filtered.forEach((s: any) => {
          allResults.push({
            type: 'student', title: s.name,
            subtitle: `${s.grade || ''} ${s.studentId ? '- ' + s.studentId : ''}`.trim(),
            href: '/dashboard/students', icon: Users,
          });
        });
      }

      // Search exams
      const examsRes = await fetch('/api/exams');
      if (examsRes.ok) {
        const exams = await examsRes.json();
        const filtered = (Array.isArray(exams) ? exams : [])
          .filter((e: any) => e.title?.includes(q))
          .slice(0, 5);
        filtered.forEach((e: any) => {
          allResults.push({
            type: 'exam', title: e.title,
            subtitle: `${e.status === 'active' ? 'نشط' : e.status === 'closed' ? 'مغلق' : 'مسودة'}`,
            href: '/dashboard/exams', icon: FileText,
          });
        });
      }

      // Search question banks
      const banksRes = await fetch('/api/question-banks');
      if (banksRes.ok) {
        const banks = await banksRes.json();
        const filtered = (Array.isArray(banks) ? banks : [])
          .filter((b: any) => b.name?.includes(q) || b.subject?.includes(q))
          .slice(0, 5);
        filtered.forEach((b: any) => {
          allResults.push({
            type: 'bank', title: b.name,
            subtitle: b.subject + (b.grade ? ` - ${b.grade}` : ''),
            href: '/dashboard/question-banks', icon: BookOpen,
          });
        });
      }

      setResults(allResults);
    } catch { setResults([]); }
    setLoading(false);
  }, []);

  const typeColors: Record<string, string> = {
    student: 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300',
    exam: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
    bank: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300',
    result: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  };

  const typeLabels: Record<string, string> = {
    student: 'طالب', exam: 'اختبار', bank: 'بنك أسئلة', result: 'نتيجة',
  };

  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <>
      {/* Search Button */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors w-full"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-right">بحث...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10px] text-gray-400 font-mono border border-gray-200 dark:border-gray-700">
          Ctrl+K
        </kbd>
      </button>

      {/* Search Modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[10vh]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden border border-gray-200 dark:border-gray-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <Search className="w-5 h-5 text-gray-400 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="ابحث عن طالب، اختبار، بنك أسئلة..."
                  className="flex-1 bg-transparent outline-none text-gray-900 dark:text-gray-100 placeholder:text-gray-400 text-base"
                  dir="rtl"
                />
                {query && (
                  <button onClick={() => { setQuery(''); setResults([]); }} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : results.length > 0 ? (
                  <div className="space-y-1">
                    {results.map((result, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelect(result.href)}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-right"
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${typeColors[result.type]}`}>
                          <result.icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{result.title}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{result.subtitle}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${typeColors[result.type]}`}>
                          {typeLabels[result.type]}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : query.length >= 2 ? (
                  <div className="text-center py-8 text-gray-400">
                    <GraduationCap className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد نتائج لـ &quot;{query}&quot;</p>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">اكتب للبحث في النظام</p>
                    <div className="flex items-center justify-center gap-4 mt-3">
                      {['طالب', 'اختبار', 'بنك أسئلة'].map(label => (
                        <span key={label} className="text-xs text-gray-400">{label}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
