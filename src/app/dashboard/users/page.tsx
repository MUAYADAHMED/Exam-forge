'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Users, Plus, Trash2, Pencil, Shield, Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';

interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'teacher' | 'student';
  email?: string | null;
  isActive: boolean;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  teacher: 'معلم',
  student: 'طالب',
};

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-red-100 text-red-700',
  teacher: 'bg-blue-100 text-blue-700',
  student: 'bg-green-100 text-green-700',
};

const ROLE_BADGE: Record<string, string> = {
  admin: 'bg-red-500',
  teacher: 'bg-blue-500',
  student: 'bg-green-500',
};



export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    role: 'teacher' as string,
    email: '',
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        const users = Array.isArray(data) ? data.map((u: any) => ({ ...u, name: u.displayName || u.name })) : [];
        setUsers(users);
      }
    } catch {
      toast.error('خطأ في تحميل المستخدمين');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAdd = async () => {
    if (!form.name || !form.username) {
      toast.error('الاسم واسم المستخدم مطلوبان');
      return;
    }
    if (!form.password) {
      toast.error('كلمة المرور مطلوبة');
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: form.name,
          username: form.username,
          password: form.password,
          role: form.role,
          email: form.email || null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('تمت إضافة المستخدم بنجاح');
        setAddOpen(false);
        setForm({ name: '', username: '', password: '', role: 'teacher', email: '' });
        fetchUsers();
      } else {
        toast.error(data.error || 'حدث خطأ في إضافة المستخدم');
      }
    } catch {
      toast.error('خطأ في الاتصال بالخادم');
    }
  };

  const handleEdit = async () => {
    if (!editUser) return;

    if (!form.name || !form.username) {
      toast.error('الاسم واسم المستخدم مطلوبان');
      return;
    }

    try {
      const updateData: Record<string, any> = {
        id: editUser.id,
        displayName: form.name,
        username: form.username,
        role: form.role,
        email: form.email || null,
      };
      if (form.password) {
        updateData.password = form.password;
      }

      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('تم تحديث المستخدم بنجاح');
        setEditOpen(false);
        setEditUser(null);
        fetchUsers();
      } else {
        toast.error(data.error || 'حدث خطأ في تحديث المستخدم');
      }
    } catch {
      toast.error('خطأ في الاتصال بالخادم');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/users?id=${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        toast.success('تم حذف المستخدم بنجاح');
        fetchUsers();
      } else {
        toast.error(data.error || 'حدث خطأ في حذف المستخدم');
      }
    } catch {
      toast.error('خطأ في الاتصال بالخادم');
    }
  };

  const openEditDialog = (user: User) => {
    setEditUser(user);
    setForm({
      name: user.name,
      username: user.username,
      password: '',
      role: user.role,
      email: (user as any).email || '',
    });
    setEditOpen(true);
  };

  const openAddDialog = () => {
    setForm({ name: '', username: '', password: '', role: 'teacher', email: '' });
    setAddOpen(true);
  };

  // Filter users by search
  const filteredUsers = users.filter((user) =>
    (user.name || '').includes(searchQuery) ||
    (user.username || '').includes(searchQuery) ||
    ROLE_LABELS[user.role]?.includes(searchQuery)
  );

  // Count by role
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const teacherCount = users.filter((u) => u.role === 'teacher').length;
  const studentCount = users.filter((u) => u.role === 'student').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">إدارة المستخدمين</h1>
          <p className="text-gray-500 mt-1">{users.length} مستخدم مسجل</p>
        </div>
        <Button
          onClick={openAddDialog}
          className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2"
        >
          <Plus className="w-4 h-4" />
          إضافة مستخدم
        </Button>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent dir="rtl" className="max-w-lg">
            <DialogHeader>
              <DialogTitle>إضافة مستخدم جديد</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>الاسم الكامل</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="الاسم الكامل"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>اسم المستخدم</Label>
                <Input
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="اسم المستخدم لتسجيل الدخول"
                  className="mt-1"
                  dir="ltr"
                />
              </div>
              <div>
                <Label>كلمة المرور</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="كلمة المرور"
                  className="mt-1"
                  dir="ltr"
                />
              </div>
              <div>
                <Label>الدور</Label>
                <Select value={form.role} onValueChange={(val) => setForm({ ...form, role: val })}>
                  <SelectTrigger className="w-full mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">مدير النظام</SelectItem>
                    <SelectItem value="teacher">معلم</SelectItem>
                    <SelectItem value="student">طالب</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleAdd} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
                إضافة المستخدم
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card className="border-0 bg-red-50">
            <CardContent className="p-4 text-center">
              <Shield className="w-5 h-5 mx-auto text-red-600 mb-1" />
              <div className="text-2xl font-bold text-red-700">{adminCount}</div>
              <div className="text-xs text-red-600">مدير النظام</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="border-0 bg-blue-50">
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto text-blue-600 mb-1" />
              <div className="text-2xl font-bold text-blue-700">{teacherCount}</div>
              <div className="text-xs text-blue-600">معلم</div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 bg-green-50">
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto text-green-600 mb-1" />
              <div className="text-2xl font-bold text-green-700">{studentCount}</div>
              <div className="text-xs text-green-600">طالب</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث بالاسم أو اسم المستخدم أو الدور..."
          className="pr-10 rounded-xl h-11 border-gray-200"
        />
      </div>

      {/* Users Table */}
      <Card className="border-0 bg-white overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 animate-pulse space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 bg-gray-100 rounded" />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">{searchQuery ? 'لا توجد نتائج للبحث' : 'لا يوجد مستخدمين'}</p>
              <p className="text-sm mt-1">
                {searchQuery ? 'جرب كلمات بحث مختلفة' : 'أضف مستخدم جديد للبدء'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16 text-center">#</TableHead>
                    <TableHead>المستخدم</TableHead>
                    <TableHead className="hidden sm:table-cell">اسم المستخدم</TableHead>
                    <TableHead>الدور</TableHead>
                    <TableHead className="hidden lg:table-cell">تاريخ التسجيل</TableHead>
                    <TableHead className="w-24 text-center">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user, i) => (
                    <TableRow key={user.id} className="group">
                      <TableCell className="text-center text-gray-400 text-sm">{i + 1}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 ${ROLE_BADGE[user.role] || 'bg-gray-500'} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            <span className="text-white text-sm font-bold">
                              {user.name.charAt(0)}
                            </span>
                          </div>
                          <span className="font-medium text-gray-900">{user.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-gray-500 font-mono text-sm" dir="ltr">
                        {user.username}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${ROLE_COLORS[user.role] || ''} text-xs font-medium border-0`}>
                          {ROLE_LABELS[user.role] || user.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-gray-400 text-sm">
                        {new Date(user.createdAt).toLocaleDateString('ar-YE')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(user)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-400 hover:text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف المستخدم؟</AlertDialogTitle>
                                <AlertDialogDescription>
                                  سيتم حذف المستخدم &quot;{user.name}&quot; نهائياً. هذا الإجراء لا يمكن التراجع عنه.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(user.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  حذف
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => {
        setEditOpen(open);
        if (!open) setEditUser(null);
      }}>
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader>
            <DialogTitle>تعديل المستخدم</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>الاسم الكامل</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>اسم المستخدم</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>كلمة المرور الجديدة (اتركها فارغة لعدم التغيير)</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="كلمة المرور الجديدة"
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>الدور</Label>
              <Select value={form.role} onValueChange={(val) => setForm({ ...form, role: val })}>
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">مدير النظام</SelectItem>
                  <SelectItem value="teacher">معلم</SelectItem>
                  <SelectItem value="student">طالب</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleEdit} className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              حفظ التعديلات
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
