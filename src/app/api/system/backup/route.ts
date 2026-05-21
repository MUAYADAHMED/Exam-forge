import { db } from '@/lib/db';
import { authenticateRequest } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/system/backup — returns backup history AND auto-backup settings
export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const singleId = searchParams.get('id');

    // If id param, return single backup record data for download
    if (singleId) {
      const record = await db.backupRecord.findUnique({ where: { id: singleId } });
      if (!record) {
        return NextResponse.json({ error: 'سجل النسخة الاحتياطية غير موجود' }, { status: 404 });
      }
      return NextResponse.json({ record });
    }

    // Fetch backup history
    const records = await db.backupRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Fetch auto-backup settings from SchoolSettings
    const [enabledSetting, intervalSetting] = await Promise.all([
      db.schoolSettings.findUnique({ where: { key: 'auto_backup_enabled' } }),
      db.schoolSettings.findUnique({ where: { key: 'auto_backup_interval' } }),
    ]);

    return NextResponse.json({
      records,
      autoBackup: {
        enabled: enabledSetting?.value === 'true',
        interval: intervalSetting?.value || 'daily',
      },
    });
  } catch (error: any) {
    console.error('Backup GET error:', error);
    return NextResponse.json({ error: 'فشل في تحميل سجلات النسخ الاحتياطي' }, { status: 500 });
  }
}

// POST /api/system/backup — creates a full backup
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const user = auth.user;
  const startTime = Date.now();

  try {
    // Back up ALL tables from the database
    const [
      questionBanks,
      questions,
      exams,
      examModels,
      examQuestions,
      students,
      answerSheets,
      results,
      users,
      schoolSettings,
      gradingScales,
      classSections,
      schoolSubjects,
      curriculumTopics,
      subjectCurricula,
      supplementaryMaterials,
      notifications,
      auditLogs,
      teachers,
      attendances,
      studentGrades,
      academicEvents,
      announcements,
      feePayments,
      messages,
      savedReports,
      homework,
      homeworkSubmissions,
      resources,
      resourceBookings,
      parents,
      expenses,
      incomes,
      budgets,
      salaryPayments,
      certificateTemplates,
      studentCertificates,
      backupRecords,
      salaries,
      certificates,
      aiConversations,
    ] = await Promise.all([
      db.questionBank.findMany(),
      db.question.findMany(),
      db.exam.findMany(),
      db.examModel.findMany(),
      db.examQuestion.findMany(),
      db.student.findMany(),
      db.answerSheet.findMany(),
      db.result.findMany(),
      db.user.findMany(),
      db.schoolSettings.findMany(),
      db.gradingScale.findMany(),
      db.classSection.findMany(),
      db.schoolSubject.findMany(),
      db.curriculumTopic.findMany(),
      db.subjectCurriculum.findMany(),
      db.supplementaryMaterial.findMany(),
      db.notification.findMany(),
      db.auditLog.findMany(),
      db.teacher.findMany(),
      db.attendance.findMany(),
      db.studentGrade.findMany(),
      db.academicEvent.findMany(),
      db.announcement.findMany(),
      db.feePayment.findMany(),
      db.message.findMany(),
      db.savedReport.findMany(),
      db.homework.findMany(),
      db.homeworkSubmission.findMany(),
      db.resource.findMany(),
      db.resourceBooking.findMany(),
      db.parent.findMany(),
      db.expense.findMany(),
      db.income.findMany(),
      db.budget.findMany(),
      db.salaryPayment.findMany(),
      db.certificateTemplate.findMany(),
      db.studentCertificate.findMany(),
      db.backupRecord.findMany(),
      db.salary.findMany(),
      db.certificate.findMany(),
      db.aiConversation.findMany(),
    ]);

    const backupData = {
      _meta: {
        version: '3.0',
        exportedAt: new Date().toISOString(),
        exportedBy: user.displayName || user.username,
      },
      questionBanks,
      questions,
      exams,
      examModels,
      examQuestions,
      students,
      answerSheets,
      results,
      users,
      schoolSettings,
      gradingScales,
      classSections,
      schoolSubjects,
      curriculumTopics,
      subjectCurricula,
      supplementaryMaterials,
      notifications,
      auditLogs,
      teachers,
      attendances,
      studentGrades,
      academicEvents,
      announcements,
      feePayments,
      messages,
      savedReports,
      homework,
      homeworkSubmissions,
      resources,
      resourceBookings,
      parents,
      expenses,
      incomes,
      budgets,
      salaryPayments,
      certificateTemplates,
      studentCertificates,
      backupRecords,
      salaries,
      certificates,
      aiConversations,
    };

    const jsonStr = JSON.stringify(backupData, null, 2);
    const fileSize = Buffer.byteLength(jsonStr, 'utf-8');

    // Count records per table
    const tables: Record<string, number> = {
      questionBanks: questionBanks.length,
      questions: questions.length,
      exams: exams.length,
      examModels: examModels.length,
      examQuestions: examQuestions.length,
      students: students.length,
      answerSheets: answerSheets.length,
      results: results.length,
      users: users.length,
      schoolSettings: schoolSettings.length,
      gradingScales: gradingScales.length,
      classSections: classSections.length,
      schoolSubjects: schoolSubjects.length,
      curriculumTopics: curriculumTopics.length,
      subjectCurricula: subjectCurricula.length,
      supplementaryMaterials: supplementaryMaterials.length,
      notifications: notifications.length,
      auditLogs: auditLogs.length,
      teachers: teachers.length,
      attendances: attendances.length,
      studentGrades: studentGrades.length,
      academicEvents: academicEvents.length,
      announcements: announcements.length,
      feePayments: feePayments.length,
      messages: messages.length,
      savedReports: savedReports.length,
      homework: homework.length,
      homeworkSubmissions: homeworkSubmissions.length,
      resources: resources.length,
      resourceBookings: resourceBookings.length,
      parents: parents.length,
      expenses: expenses.length,
      incomes: incomes.length,
      budgets: budgets.length,
      salaryPayments: salaryPayments.length,
      certificateTemplates: certificateTemplates.length,
      studentCertificates: studentCertificates.length,
      backupRecords: backupRecords.length,
      salaries: salaries.length,
      certificates: certificates.length,
      aiConversations: aiConversations.length,
    };

    const totalRecords = Object.values(tables).reduce((a, b) => a + b, 0);

    // Parse body for type (manual/auto)
    let backupType = 'manual';
    try {
      const body = await request.json();
      if (body?.type === 'auto') backupType = 'auto';
    } catch {
      // No body or invalid JSON, default to manual
    }

    // Create BackupRecord
    const record = await db.backupRecord.create({
      data: {
        type: backupType,
        status: 'completed',
        fileSize,
        tables: JSON.stringify(tables),
        recordCount: totalRecords,
        completedAt: new Date(),
        createdBy: user.displayName || user.username,
      },
    });

    // Audit log
    await logAudit({
      userId: user.userId,
      userName: user.displayName || user.username,
      action: 'export',
      entity: 'backup',
      entityId: record.id,
      details: JSON.stringify({
        type: backupType,
        fileSize,
        recordCount: totalRecords,
        duration: Date.now() - startTime,
      }),
    });

    return NextResponse.json({
      ...backupData,
      _backupRecord: {
        id: record.id,
        fileSize,
        recordCount: totalRecords,
        completedAt: record.completedAt,
      },
    });
  } catch (error: any) {
    console.error('Backup POST error:', error);

    // Try to create a failed record
    try {
      await db.backupRecord.create({
        data: {
          type: 'manual',
          status: 'failed',
          fileSize: 0,
          recordCount: 0,
          createdBy: user.displayName || user.username,
        },
      });
    } catch {}

    return NextResponse.json(
      { error: 'فشل في إنشاء النسخة الاحتياطية: ' + (error.message || 'خطأ غير معروف') },
      { status: 500 }
    );
  }
}

// DELETE /api/system/backup?id=xxx — deletes a backup record
export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const user = auth.user;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'معرف سجل النسخة الاحتياطية مطلوب' }, { status: 400 });
    }

    const record = await db.backupRecord.findUnique({ where: { id } });
    if (!record) {
      return NextResponse.json({ error: 'سجل النسخة الاحتياطية غير موجود' }, { status: 404 });
    }

    await db.backupRecord.delete({ where: { id } });

    await logAudit({
      userId: user.userId,
      userName: user.displayName || user.username,
      action: 'delete',
      entity: 'backup',
      entityId: id,
      details: `حذف سجل نسخة احتياطية - النوع: ${record.type}, الحجم: ${record.fileSize} بايت`,
    });

    return NextResponse.json({ success: true, message: 'تم حذف سجل النسخة الاحتياطية' });
  } catch (error: any) {
    console.error('Backup DELETE error:', error);
    return NextResponse.json(
      { error: 'فشل في حذف سجل النسخة الاحتياطية' },
      { status: 500 }
    );
  }
}

// PUT /api/system/backup — save auto-backup settings
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const user = auth.user;

  try {
    const body = await request.json();
    const { autoBackupEnabled, autoBackupInterval } = body;

    // Save auto_backup_enabled
    if (typeof autoBackupEnabled === 'boolean') {
      await db.schoolSettings.upsert({
        where: { key: 'auto_backup_enabled' },
        update: { value: String(autoBackupEnabled) },
        create: { key: 'auto_backup_enabled', value: String(autoBackupEnabled) },
      });
    }

    // Save auto_backup_interval
    if (autoBackupInterval && ['daily', 'weekly', 'monthly'].includes(autoBackupInterval)) {
      await db.schoolSettings.upsert({
        where: { key: 'auto_backup_interval' },
        update: { value: autoBackupInterval },
        create: { key: 'auto_backup_interval', value: autoBackupInterval },
      });
    }

    await logAudit({
      userId: user.userId,
      userName: user.displayName || user.username,
      action: 'update',
      entity: 'settings',
      details: `تحديث إعدادات النسخ الاحتياطي التلقائي: مفعل=${autoBackupEnabled}, فترة=${autoBackupInterval}`,
    });

    return NextResponse.json({ success: true, message: 'تم حفظ إعدادات النسخ الاحتياطي' });
  } catch (error: any) {
    console.error('Backup PUT error:', error);
    return NextResponse.json(
      { error: 'فشل في حفظ إعدادات النسخ الاحتياطي' },
      { status: 500 }
    );
  }
}
