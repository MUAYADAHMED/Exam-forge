import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/api-auth';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const url = new URL(request.url);
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    // Build date filter for expenses and incomes
    const dateFilter: Record<string, unknown> = {};
    if (startDate || endDate) {
      const dateConditions: Record<string, unknown> = {};
      if (startDate) dateConditions.gte = startDate;
      if (endDate) dateConditions.lte = endDate;
      dateFilter.date = dateConditions;
    }

    // Use Prisma aggregation instead of unbounded findMany
    const [expenseAgg, incomeAgg, budgetAgg, salaryAgg] = await Promise.all([
      db.expense.aggregate({
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
      db.income.aggregate({
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
      db.budget.aggregate({
        _sum: { amount: true, spent: true },
        _count: true,
      }),
      db.salary.aggregate({
        _sum: { baseSalary: true, allowances: true, deductions: true, netSalary: true },
        _count: true,
        where: dateFilter,
      }),
    ]);

    // Status breakdowns for expenses and incomes
    const [expensesByStatus, incomesByStatus] = await Promise.all([
      db.expense.groupBy({
        by: ['status'],
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
      db.income.groupBy({
        by: ['status'],
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
    ]);

    // Category breakdowns
    const [expensesByCategory, incomesByCategory] = await Promise.all([
      db.expense.groupBy({
        by: ['category'],
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
      db.income.groupBy({
        by: ['category'],
        _sum: { amount: true },
        _count: true,
        where: dateFilter,
      }),
    ]);

    const totalExpenses = expenseAgg._sum.amount || 0;
    const totalIncome = incomeAgg._sum.amount || 0;
    const totalBudget = budgetAgg._sum.amount || 0;
    const totalSpent = budgetAgg._sum.spent || 0;
    const totalSalaries = salaryAgg._sum.netSalary || 0;

    return NextResponse.json({
      summary: {
        totalExpenses,
        expenseCount: expenseAgg._count,
        totalIncome,
        incomeCount: incomeAgg._count,
        netBalance: totalIncome - totalExpenses,
        totalBudget,
        totalSpent,
        budgetRemaining: totalBudget - totalSpent,
        totalSalaries,
        salaryCount: salaryAgg._count,
      },
      expensesByStatus: expensesByStatus.map(s => ({
        status: s.status,
        total: s._sum.amount || 0,
        count: s._count,
      })),
      incomesByStatus: incomesByStatus.map(s => ({
        status: s.status,
        total: s._sum.amount || 0,
        count: s._count,
      })),
      expensesByCategory: expensesByCategory.map(c => ({
        category: c.category,
        total: c._sum.amount || 0,
        count: c._count,
      })),
      incomesByCategory: incomesByCategory.map(c => ({
        category: c.category,
        total: c._sum.amount || 0,
        count: c._count,
      })),
      filters: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
    });
  } catch (error) {
    console.error('GET /api/financial/summary error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب الملخص المالي' }, { status: 500 });
  }
}
