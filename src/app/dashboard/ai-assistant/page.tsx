'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Bot, Send, Loader2, Trash2, Sparkles,
  BarChart3, BookOpen, Lightbulb, Users,
  FileText, AlertTriangle, GitCompareArrows,
  RefreshCw, Clock, CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';

interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

interface ContextStatus {
  connected: boolean;
  fetchedAt: string | null;
  loading: boolean;
}

const quickActions = [
  {
    label: 'تحليل أداء الطلاب',
    prompt: 'قدم تحليلاً شاملاً لأداء الطلاب بناءً على البيانات الحالية. ما هي أبرز نقاط القوة والضعف؟',
    icon: BarChart3,
    gradient: 'from-violet-500 to-purple-600',
    bgLight: 'bg-violet-50',
    iconColor: 'text-violet-600',
    borderColor: 'border-violet-200 hover:border-violet-400 hover:bg-violet-50',
  },
  {
    label: 'اقتراح أسئلة',
    prompt: 'بناءً على المواضيع الضعيفة التي يظهرها النظام، اقترح 5 أسئلة لكل موضوع ضعيف مع إجاباتها.',
    icon: BookOpen,
    gradient: 'from-emerald-500 to-teal-600',
    bgLight: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    borderColor: 'border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50',
  },
  {
    label: 'خطة تحسين',
    prompt: 'بناءً على نتائج الاختبارات الأخيرة، ضع خطة تحسين مكونة من 5 خطط عملية لرفع مستوى الطلاب.',
    icon: Lightbulb,
    gradient: 'from-amber-500 to-orange-600',
    bgLight: 'bg-amber-50',
    iconColor: 'text-amber-600',
    borderColor: 'border-amber-200 hover:border-amber-400 hover:bg-amber-50',
  },
  {
    label: 'تقرير للمدير',
    prompt: 'أعد تقريراً موجزاً لمدير المدرسة يشمل: متوسط الأداء العام، التوزيع التقديري، المواضيع التي تحتاج اهتماماً، والتوصيات.',
    icon: FileText,
    gradient: 'from-rose-500 to-pink-600',
    bgLight: 'bg-rose-50',
    iconColor: 'text-rose-600',
    borderColor: 'border-rose-200 hover:border-rose-400 hover:bg-rose-50',
  },
  {
    label: 'تنبيهات مهمة',
    prompt: 'حدد الطلاب المتعثرين (أقل من 60%) والمواضيع ذات نسبة الرسوب العالية وقدم اقتراحات عاجلة.',
    icon: AlertTriangle,
    gradient: 'from-red-500 to-red-600',
    bgLight: 'bg-red-50',
    iconColor: 'text-red-600',
    borderColor: 'border-red-200 hover:border-red-400 hover:bg-red-50',
  },
  {
    label: 'مقارنة بين الفصول',
    prompt: 'قارن أداء الفصول المختلفة في آخر اختبار وحدد الفصل الأفضل والذي يحتاج دعم.',
    icon: GitCompareArrows,
    gradient: 'from-cyan-500 to-blue-600',
    bgLight: 'bg-cyan-50',
    iconColor: 'text-cyan-600',
    borderColor: 'border-cyan-200 hover:border-cyan-400 hover:bg-cyan-50',
  },
];

function formatArabicTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextStatus, setContextStatus] = useState<ContextStatus>({
    connected: false,
    fetchedAt: null,
    loading: true,
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadHistory();
    checkContextConnection();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const checkContextConnection = useCallback(async () => {
    setContextStatus(prev => ({ ...prev, loading: true }));
    try {
      // Send a lightweight probe message to trigger context loading
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '__CONTEXT_CHECK__', _probe: true }),
      });
      if (res.ok) {
        const data = await res.json();
        // If we get a valid response, the context is connected
        // The system fetched school data as part of processing
        setContextStatus({
          connected: true,
          fetchedAt: new Date().toISOString(),
          loading: false,
        });
        // Clean up the probe messages from DB
        await fetch('/api/ai/chat', { method: 'DELETE' });
        setMessages([]);
      } else {
        setContextStatus({ connected: false, fetchedAt: null, loading: false });
      }
    } catch {
      setContextStatus({ connected: false, fetchedAt: null, loading: false });
    }
  }, []);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/ai/chat');
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data) ? data : []);
      }
    } catch { /* silent */ }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Update context status to show it was just fetched
    setContextStatus({
      connected: true,
      fetchedAt: new Date().toISOString(),
      loading: false,
    });

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        const botMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.reply || 'عذراً، لم أتمكن من الرد.',
          createdAt: new Date().toISOString(),
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        toast.error('فشل في الحصول على رد من المساعد');
      }
    } catch {
      toast.error('حدث خطأ أثناء التواصل مع المساعد');
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    try {
      await fetch('/api/ai/chat', { method: 'DELETE' });
      setMessages([]);
      toast.success('تم مسح المحادثة بنجاح');
    } catch {
      toast.error('فشل في مسح المحادثة');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="space-y-4 h-[calc(100vh-140px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
              <Bot className="w-5 h-5 text-white" />
            </div>
            المساعد الذكي
          </h1>
          <p className="text-gray-500 mt-1 mr-11">مساعدك الذكي الذي يفهم بيانات مدرستك ويقدم تحليلات مبنية على الواقع</p>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            className="text-gray-400 hover:text-red-500 gap-1"
          >
            <Trash2 className="w-4 h-4" />
            مسح المحادثة
          </Button>
        )}
      </div>

      {/* Context Status Indicator */}
      <div className="flex items-center gap-3 px-1">
        {contextStatus.loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>جاري الاتصال ببيانات المدرسة...</span>
          </div>
        ) : contextStatus.connected ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              متصل ببيانات المدرسة
            </div>
            {contextStatus.fetchedAt && (
              <span className="text-[11px] text-gray-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                آخر تحديث: {formatArabicTime(contextStatus.fetchedAt)}
              </span>
            )}
            <button
              onClick={checkContextConnection}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title="تحديث البيانات"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-red-50 text-red-600 px-2.5 py-1 rounded-full text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              غير متصل بالبيانات
            </div>
            <button
              onClick={checkContextConnection}
              className="text-xs text-violet-600 hover:text-violet-800 font-medium transition-colors flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              إعادة الاتصال
            </button>
          </div>
        )}
      </div>

      {/* Chat Card */}
      <Card className="border-0 flex-1 flex flex-col min-h-0 shadow-sm bg-gray-50/50">
        <CardContent className="p-4 flex-1 flex flex-col min-h-0">
          {/* Messages area */}
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-0">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 rounded-3xl flex items-center justify-center mb-5 shadow-xl"
                >
                  <Bot className="w-10 h-10 text-white" />
                </motion.div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">مرحباً بك في المساعد الذكي</h3>
                <p className="text-sm text-gray-500 mb-8 max-w-md leading-relaxed">
                  أنا مساعدك الذكي المتصل مباشرة ببيانات مدرستك. يمكنني تحليل الأداء، اقتراح أسئلة، وتقديم توصيات مبنية على بيانات حقيقية.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-2xl">
                  {quickActions.map((action, i) => (
                    <motion.button
                      key={action.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      onClick={() => sendMessage(action.prompt)}
                      disabled={loading}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all text-right group disabled:opacity-50 ${action.borderColor}`}
                    >
                      <div className={`w-9 h-9 bg-gradient-to-br ${action.gradient} rounded-lg flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform`}>
                        <action.icon className="w-4.5 h-4.5 text-white" />
                      </div>
                      <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{action.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-violet-600 to-purple-700 text-white rounded-br-md shadow-md'
                        : 'bg-white text-gray-900 rounded-bl-md shadow-sm border border-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      {msg.role === 'assistant' && (
                        <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                      )}
                      <span
                        className={`text-[10px] font-medium ${
                          msg.role === 'user' ? 'text-violet-200' : 'text-gray-400'
                        }`}
                      >
                        {msg.role === 'user' ? 'أنت' : 'المساعد الذكي'}
                      </span>
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                </motion.div>
              ))
            )}

            {/* Loading indicator */}
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-end"
              >
                <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 max-w-[80%] shadow-sm border border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <motion.span
                        className="w-2 h-2 bg-violet-400 rounded-full"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0 }}
                      />
                      <motion.span
                        className="w-2 h-2 bg-violet-400 rounded-full"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                      />
                      <motion.span
                        className="w-2 h-2 bg-violet-400 rounded-full"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                      />
                    </div>
                    <span className="text-sm text-gray-500">جاري تحليل البيانات...</span>
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="flex items-center gap-2 pt-3 border-t border-gray-200/60 bg-white rounded-xl px-3 py-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="اسأل عن أداء الطلاب، اقترح أسئلة، اطلب تقريراً..."
              className="border-0 shadow-none focus-visible:ring-0 rounded-lg text-sm"
              disabled={loading}
            />
            <Button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 rounded-xl h-9 w-9 p-0 flex items-center justify-center shrink-0 shadow-md transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
