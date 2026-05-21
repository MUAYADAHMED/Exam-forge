import { db } from '@/lib/db';
import { authenticateRequest, safeParseBody } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/system/restore — restores ALL tables from a backup
export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const user = auth.user;

  // Safely parse body
  const parsed = await safeParseBody(request);
  if (parsed instanceof NextResponse) return parsed;
  const body = parsed.body;

  // Validate that the data has the required tables
  if (!body.questionBanks || !body.questions || !body.exams) {
    return NextResponse.json(
      { error: 'بيانات النسخة الاحتياطية غير صالحة - يوجد جداول مفقودة' },
      { status: 400 }
    );
  }

  const startTime = Date.now();

  try {
    // Start a transaction to restore all data
    await db.$transaction(async (tx) => {
      // ═══════════════════════════════════════════════════════
      // CLEAR existing data in reverse dependency order
      // ═══════════════════════════════════════════════════════

      // Leaf tables first (no dependents)
      await tx.auditLog.deleteMany();
      await tx.notification.deleteMany();
      await tx.backupRecord.deleteMany();

      // Results & Answer Sheets
      await tx.result.deleteMany();
      await tx.answerSheet.deleteMany();

      // Exam structure
      await tx.examQuestion.deleteMany();
      await tx.examModel.deleteMany();
      await tx.exam.deleteMany();

      // Questions & Banks
      await tx.question.deleteMany();
      await tx.questionBank.deleteMany();

      // Students & ERP
      await tx.studentGrade.deleteMany();
      await tx.attendance.deleteMany();
      await tx.homeworkSubmission.deleteMany();
      await tx.homework.deleteMany();
      await tx.student.deleteMany();

      // Financial
      await tx.salaryPayment.deleteMany();
      await tx.salary.deleteMany();
      await tx.feePayment.deleteMany();
      await tx.expense.deleteMany();
      await tx.income.deleteMany();
      await tx.budget.deleteMany();

      // Resources
      await tx.resourceBooking.deleteMany();
      await tx.resource.deleteMany();

      // Certificates
      await tx.certificate.deleteMany();
      await tx.studentCertificate.deleteMany();
      await tx.certificateTemplate.deleteMany();

      // Messages & Reports
      await tx.message.deleteMany();
      await tx.savedReport.deleteMany();

      // Parents
      await tx.parent.deleteMany();

      // Events & Announcements
      await tx.academicEvent.deleteMany();
      await tx.announcement.deleteMany();

      // Teachers
      await tx.teacher.deleteMany();

      // Curriculum
      await tx.supplementaryMaterial.deleteMany();
      await tx.subjectCurriculum.deleteMany();
      await tx.curriculumTopic.deleteMany();
      await tx.schoolSubject.deleteMany();

      // Classes & Grading
      await tx.classSection.deleteMany();
      await tx.gradingScale.deleteMany();

      // AI Conversations
      await tx.aiConversation.deleteMany();

      // Settings & Users (last)
      await tx.schoolSettings.deleteMany();
      await tx.user.deleteMany();

      // ═══════════════════════════════════════════════════════
      // RESTORE data in dependency order
      // ═══════════════════════════════════════════════════════

      // Users first (others may reference them)
      if (body.users && Array.isArray(body.users)) {
        for (const item of body.users) {
          await tx.user.create({
            data: {
              id: item.id,
              username: item.username,
              password: item.password,
              displayName: item.displayName,
              role: item.role || 'teacher',
              email: item.email || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // SchoolSettings
      if (body.schoolSettings && Array.isArray(body.schoolSettings)) {
        for (const item of body.schoolSettings) {
          await tx.schoolSettings.create({
            data: {
              id: item.id,
              key: item.key,
              value: item.value,
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // AiConversations
      if (body.aiConversations && Array.isArray(body.aiConversations)) {
        for (const item of body.aiConversations) {
          await tx.aiConversation.create({
            data: {
              id: item.id,
              userId: item.userId || null,
              role: item.role || 'user',
              content: item.content,
              context: item.context || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // GradingScale
      if (body.gradingScales && Array.isArray(body.gradingScales)) {
        for (const item of body.gradingScales) {
          await tx.gradingScale.create({
            data: {
              id: item.id,
              minScore: item.minScore,
              maxScore: item.maxScore,
              gradeLabel: item.gradeLabel,
              gradeEn: item.gradeEn || null,
              color: item.color || null,
              passMark: item.passMark !== undefined ? item.passMark : true,
              orderIndex: item.orderIndex || 0,
            },
          });
        }
      }

      // ClassSections
      if (body.classSections && Array.isArray(body.classSections)) {
        for (const item of body.classSections) {
          await tx.classSection.create({
            data: {
              id: item.id,
              name: item.name,
              grade: item.grade,
              sectionType: item.sectionType || null,
              capacity: item.capacity || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // SchoolSubjects
      if (body.schoolSubjects && Array.isArray(body.schoolSubjects)) {
        for (const item of body.schoolSubjects) {
          await tx.schoolSubject.create({
            data: {
              id: item.id,
              name: item.name,
              nameEn: item.nameEn || null,
              grades: item.grades,
              isCore: item.isCore !== undefined ? item.isCore : true,
              orderIndex: item.orderIndex || 0,
              parentId: item.parentId || null,
              hasSubSubjects: item.hasSubSubjects || false,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // CurriculumTopics
      if (body.curriculumTopics && Array.isArray(body.curriculumTopics)) {
        for (const item of body.curriculumTopics) {
          await tx.curriculumTopic.create({
            data: {
              id: item.id,
              subjectId: item.subjectId,
              grade: item.grade,
              unit: item.unit || null,
              title: item.title,
              description: item.description || null,
              orderIndex: item.orderIndex || 0,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // SubjectCurricula
      if (body.subjectCurricula && Array.isArray(body.subjectCurricula)) {
        for (const item of body.subjectCurricula) {
          await tx.subjectCurriculum.create({
            data: {
              id: item.id,
              subjectId: item.subjectId,
              grade: item.grade,
              title: item.title,
              description: item.description || null,
              pdfUrl: item.pdfUrl,
              pdfFileName: item.pdfFileName,
              fileSize: item.fileSize || null,
              uploadedBy: item.uploadedBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // SupplementaryMaterials
      if (body.supplementaryMaterials && Array.isArray(body.supplementaryMaterials)) {
        for (const item of body.supplementaryMaterials) {
          await tx.supplementaryMaterial.create({
            data: {
              id: item.id,
              subjectId: item.subjectId || null,
              grade: item.grade || null,
              title: item.title,
              description: item.description || null,
              fileUrl: item.fileUrl || null,
              fileName: item.fileName || null,
              fileType: item.fileType || null,
              content: item.content || null,
              uploadedBy: item.uploadedBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Teachers
      if (body.teachers && Array.isArray(body.teachers)) {
        for (const item of body.teachers) {
          await tx.teacher.create({
            data: {
              id: item.id,
              name: item.name,
              phone: item.phone || null,
              email: item.email || null,
              subjectIds: item.subjectIds || null,
              grades: item.grades || null,
              sectionIds: item.sectionIds || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // QuestionBanks
      if (body.questionBanks && Array.isArray(body.questionBanks)) {
        for (const item of body.questionBanks) {
          await tx.questionBank.create({
            data: {
              id: item.id,
              name: item.name,
              subject: item.subject,
              grade: item.grade || null,
              semester: item.semester || null,
              examType: item.examType || null,
              subjectId: item.subjectId || null,
              createdBy: item.createdBy || 'SYSTEM_USER',
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Questions
      if (body.questions && Array.isArray(body.questions)) {
        for (const item of body.questions) {
          await tx.question.create({
            data: {
              id: item.id,
              bankId: item.bankId,
              type: item.type,
              text: item.text,
              choices: item.choices || null,
              correctAnswer: item.correctAnswer,
              rubric: item.rubric || null,
              maxScore: item.maxScore || 1,
              topic: item.topic || null,
              difficulty: item.difficulty || null,
              orderIndex: item.orderIndex || 0,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Exams
      if (body.exams && Array.isArray(body.exams)) {
        for (const item of body.exams) {
          await tx.exam.create({
            data: {
              id: item.id,
              title: item.title,
              bankId: item.bankId,
              modelsCount: item.modelsCount || 3,
              tfCount: item.tfCount || 10,
              mcCount: item.mcCount || 20,
              essayCount: item.essayCount || 0,
              essayMaxScore: item.essayMaxScore || 5,
              schoolName: item.schoolName || 'مدرسة النور',
              notes: item.notes || null,
              status: item.status || 'draft',
              createdBy: item.createdBy || 'SYSTEM_USER',
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
              grade: item.grade || null,
              semester: item.semester || null,
              examType: item.examType || null,
            },
          });
        }
      }

      // ExamModels
      if (body.examModels && Array.isArray(body.examModels)) {
        for (const item of body.examModels) {
          await tx.examModel.create({
            data: {
              id: item.id,
              examId: item.examId,
              name: item.name,
              modelNumber: item.modelNumber || null,
              modelCode: item.modelCode || null,
              studentName: item.studentName || null,
              seatNumber: item.seatNumber || null,
              qrData: item.qrData || null,
              barcodeData: item.barcodeData || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // ExamQuestions
      if (body.examQuestions && Array.isArray(body.examQuestions)) {
        for (const item of body.examQuestions) {
          await tx.examQuestion.create({
            data: {
              id: item.id,
              modelId: item.modelId,
              examId: item.examId,
              questionText: item.questionText,
              type: item.type,
              choices: item.choices || null,
              correctAnswer: item.correctAnswer,
              rubric: item.rubric || null,
              maxScore: item.maxScore || 1,
              topic: item.topic || null,
              difficulty: item.difficulty || null,
              questionOrder: item.questionOrder || 0,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // Students
      if (body.students && Array.isArray(body.students)) {
        for (const item of body.students) {
          await tx.student.create({
            data: {
              id: item.id,
              name: item.name,
              studentId: item.studentId || null,
              grade: item.grade || null,
              classRoom: item.classRoom || null,
              classSectionId: item.classSectionId || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // AnswerSheets
      if (body.answerSheets && Array.isArray(body.answerSheets)) {
        for (const item of body.answerSheets) {
          await tx.answerSheet.create({
            data: {
              id: item.id,
              examId: item.examId,
              modelId: item.modelId,
              studentName: item.studentName || null,
              status: item.status || 'pending',
              imageUrl: item.imageUrl || null,
              imagePath: item.imagePath || null,
              detectedModelCode: item.detectedModelCode || null,
              essayAnswers: item.essayAnswers || null,
              essayScores: item.essayScores || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // Results
      if (body.results && Array.isArray(body.results)) {
        for (const item of body.results) {
          await tx.result.create({
            data: {
              id: item.id,
              sheetId: item.sheetId,
              modelId: item.modelId || null,
              studentId: item.studentId || null,
              studentName: item.studentName || null,
              totalScore: item.totalScore,
              maxScore: item.maxScore,
              percentage: item.percentage || null,
              aiAnalysis: item.aiAnalysis || null,
              answers: item.answers || null,
              correctAnswers: item.correctAnswers || null,
              wrongAnswers: item.wrongAnswers || null,
              unanswered: item.unanswered || null,
              essayTotal: item.essayTotal || null,
              essayMax: item.essayMax || null,
              gradeLabel: item.gradeLabel || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // Attendances
      if (body.attendances && Array.isArray(body.attendances)) {
        for (const item of body.attendances) {
          await tx.attendance.create({
            data: {
              id: item.id,
              studentId: item.studentId || null,
              studentName: item.studentName || null,
              grade: item.grade || null,
              section: item.section || null,
              date: item.date,
              status: item.status || 'present',
              teacherId: item.teacherId || null,
              notes: item.notes || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }

      // StudentGrades
      if (body.studentGrades && Array.isArray(body.studentGrades)) {
        for (const item of body.studentGrades) {
          await tx.studentGrade.create({
            data: {
              id: item.id,
              studentId: item.studentId || null,
              studentName: item.studentName || null,
              grade: item.grade || null,
              section: item.section || null,
              subject: item.subject || null,
              semester: item.semester || null,
              examType: item.examType || null,
              score: item.score,
              maxScore: item.maxScore,
              percentage: item.percentage || null,
              gradeLabel: item.gradeLabel || null,
              notes: item.notes || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // AcademicEvents
      if (body.academicEvents && Array.isArray(body.academicEvents)) {
        for (const item of body.academicEvents) {
          await tx.academicEvent.create({
            data: {
              id: item.id,
              title: item.title,
              description: item.description || null,
              startDate: item.startDate,
              endDate: item.endDate || null,
              type: item.type || 'event',
              grade: item.grade || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Announcements
      if (body.announcements && Array.isArray(body.announcements)) {
        for (const item of body.announcements) {
          await tx.announcement.create({
            data: {
              id: item.id,
              title: item.title,
              content: item.content,
              type: item.type || 'info',
              grade: item.grade || null,
              createdBy: item.createdBy || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // FeePayments
      if (body.feePayments && Array.isArray(body.feePayments)) {
        for (const item of body.feePayments) {
          await tx.feePayment.create({
            data: {
              id: item.id,
              studentId: item.studentId || null,
              studentName: item.studentName || null,
              grade: item.grade || null,
              amount: item.amount,
              paidAmount: item.paidAmount || 0,
              status: item.status || 'pending',
              semester: item.semester || null,
              paymentDate: item.paymentDate || null,
              paymentMethod: item.paymentMethod || null,
              receiptNumber: item.receiptNumber || null,
              notes: item.notes || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Messages
      if (body.messages && Array.isArray(body.messages)) {
        for (const item of body.messages) {
          await tx.message.create({
            data: {
              id: item.id,
              senderId: item.senderId,
              senderName: item.senderName,
              senderRole: item.senderRole || 'teacher',
              recipientType: item.recipientType || 'all',
              recipientId: item.recipientId || null,
              recipientName: item.recipientName || null,
              subject: item.subject,
              content: item.content,
              priority: item.priority || 'normal',
              isRead: item.isRead || false,
              readBy: item.readBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // SavedReports
      if (body.savedReports && Array.isArray(body.savedReports)) {
        for (const item of body.savedReports) {
          await tx.savedReport.create({
            data: {
              id: item.id,
              title: item.title,
              type: item.type,
              parameters: item.parameters || null,
              description: item.description || null,
              grade: item.grade || null,
              semester: item.semester || null,
              dateFrom: item.dateFrom || null,
              dateTo: item.dateTo || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Homework
      if (body.homework && Array.isArray(body.homework)) {
        for (const item of body.homework) {
          await tx.homework.create({
            data: {
              id: item.id,
              title: item.title,
              description: item.description || null,
              subject: item.subject || null,
              grade: item.grade || null,
              section: item.section || null,
              dueDate: item.dueDate || null,
              status: item.status || 'active',
              maxScore: item.maxScore || 100,
              attachments: item.attachments || null,
              notes: item.notes || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // HomeworkSubmissions
      if (body.homeworkSubmissions && Array.isArray(body.homeworkSubmissions)) {
        for (const item of body.homeworkSubmissions) {
          await tx.homeworkSubmission.create({
            data: {
              id: item.id,
              homeworkId: item.homeworkId,
              studentId: item.studentId || null,
              studentName: item.studentName || null,
              content: item.content || null,
              fileUrl: item.fileUrl || null,
              fileName: item.fileName || null,
              score: item.score || null,
              maxScore: item.maxScore || null,
              feedback: item.feedback || null,
              status: item.status || 'submitted',
              submittedAt: new Date(item.submittedAt),
              gradedAt: item.gradedAt ? new Date(item.gradedAt) : null,
              gradedBy: item.gradedBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Resources
      if (body.resources && Array.isArray(body.resources)) {
        for (const item of body.resources) {
          await tx.resource.create({
            data: {
              id: item.id,
              name: item.name,
              type: item.type,
              location: item.location || null,
              capacity: item.capacity || null,
              description: item.description || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // ResourceBookings
      if (body.resourceBookings && Array.isArray(body.resourceBookings)) {
        for (const item of body.resourceBookings) {
          await tx.resourceBooking.create({
            data: {
              id: item.id,
              resourceId: item.resourceId,
              userId: item.userId,
              userName: item.userName,
              date: item.date,
              startTime: item.startTime,
              endTime: item.endTime,
              purpose: item.purpose || null,
              status: item.status || 'confirmed',
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Parents
      if (body.parents && Array.isArray(body.parents)) {
        for (const item of body.parents) {
          await tx.parent.create({
            data: {
              id: item.id,
              name: item.name,
              phone: item.phone || null,
              email: item.email || null,
              relation: item.relation || 'father',
              studentIds: item.studentIds || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Expenses
      if (body.expenses && Array.isArray(body.expenses)) {
        for (const item of body.expenses) {
          await tx.expense.create({
            data: {
              id: item.id,
              title: item.title || item.description || '',
              amount: item.amount,
              category: item.category || 'general',
              date: item.date,
              description: item.description || null,
              receiptUrl: item.receiptUrl || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Incomes
      if (body.incomes && Array.isArray(body.incomes)) {
        for (const item of body.incomes) {
          await tx.income.create({
            data: {
              id: item.id,
              title: item.title || item.description || '',
              amount: item.amount,
              category: item.category || 'tuition',
              date: item.date,
              description: item.description || null,
              receiptUrl: item.receiptUrl || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Budgets
      if (body.budgets && Array.isArray(body.budgets)) {
        for (const item of body.budgets) {
          await tx.budget.create({
            data: {
              id: item.id,
              title: item.title || item.category || '',
              amount: item.amount || item.allocated || 0,
              spent: item.spent || 0,
              category: item.category || 'general',
              period: item.period,
              description: item.description || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // SalaryPayments
      if (body.salaryPayments && Array.isArray(body.salaryPayments)) {
        for (const item of body.salaryPayments) {
          await tx.salaryPayment.create({
            data: {
              id: item.id,
              teacherId: item.teacherId || null,
              teacherName: item.teacherName || '',
              amount: item.amount,
              month: item.month,
              status: item.status || 'pending',
              paymentDate: item.paymentDate || null,
              notes: item.notes || null,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Salaries
      if (body.salaries && Array.isArray(body.salaries)) {
        for (const item of body.salaries) {
          await tx.salary.create({
            data: {
              id: item.id,
              teacherId: item.teacherId || null,
              teacherName: item.teacherName || null,
              baseSalary: item.baseSalary,
              allowances: item.allowances || 0,
              deductions: item.deductions || 0,
              netSalary: item.netSalary,
              month: item.month,
              status: item.status || 'pending',
              paidDate: item.paidDate || null,
              notes: item.notes || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // CertificateTemplates
      if (body.certificateTemplates && Array.isArray(body.certificateTemplates)) {
        for (const item of body.certificateTemplates) {
          await tx.certificateTemplate.create({
            data: {
              id: item.id,
              name: item.name,
              template: item.template || item.config || '{}',
              type: item.type || 'appreciation',
              description: item.description || null,
              isActive: item.isActive !== undefined ? item.isActive : true,
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // StudentCertificates
      if (body.studentCertificates && Array.isArray(body.studentCertificates)) {
        for (const item of body.studentCertificates) {
          await tx.studentCertificate.create({
            data: {
              id: item.id,
              studentId: item.studentId || null,
              studentName: item.studentName || '',
              templateId: item.templateId || null,
              templateName: item.templateName || null,
              type: item.type || 'appreciation',
              title: item.title || '',
              description: item.description || null,
              issuedDate: item.issuedDate || new Date().toISOString().slice(0, 10),
              issuedBy: item.issuedBy || null,
              certificateNo: item.certificateNo || item.certificateNumber || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Certificates
      if (body.certificates && Array.isArray(body.certificates)) {
        for (const item of body.certificates) {
          await tx.certificate.create({
            data: {
              id: item.id,
              studentId: item.studentId || null,
              studentName: item.studentName,
              templateId: item.templateId || null,
              type: item.type || 'appreciation',
              academicYear: item.academicYear || null,
              grade: item.grade || null,
              semester: item.semester || null,
              subjects: item.subjects || null,
              schoolName: item.schoolName || 'مدرسة النور',
              issueDate: item.issueDate || null,
              certificateNumber: item.certificateNumber || null,
              notes: item.notes || null,
              status: item.status || 'active',
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            },
          });
        }
      }

      // Notifications
      if (body.notifications && Array.isArray(body.notifications)) {
        for (const item of body.notifications) {
          await tx.notification.create({
            data: {
              id: item.id,
              type: item.type,
              title: item.title,
              message: item.message,
              read: item.read || false,
              actionUrl: item.actionUrl || null,
              createdAt: new Date(item.createdAt),
              userId: item.userId || null,
            },
          });
        }
      }

      // BackupRecords (restore these too)
      if (body.backupRecords && Array.isArray(body.backupRecords)) {
        for (const item of body.backupRecords) {
          await tx.backupRecord.create({
            data: {
              id: item.id,
              type: item.type || 'manual',
              status: item.status || 'completed',
              fileSize: item.fileSize || 0,
              tables: item.tables || null,
              recordCount: item.recordCount || 0,
              completedAt: new Date(item.completedAt),
              createdBy: item.createdBy || null,
              createdAt: new Date(item.createdAt),
            },
          });
        }
      }
    });

    // Audit log (outside transaction so it's always recorded)
    await logAudit({
      userId: user.userId,
      userName: user.displayName || user.username,
      action: 'import',
      entity: 'backup',
      details: JSON.stringify({
        duration: Date.now() - startTime,
      }),
    });

    return NextResponse.json({ success: true, message: 'تمت استعادة البيانات بنجاح' });
  } catch (error: any) {
    console.error('Restore Error:', error);

    await logAudit({
      userId: user.userId,
      userName: user.displayName || user.username,
      action: 'import',
      entity: 'backup',
      details: JSON.stringify({ failed: true, error: error.message }),
    });

    return NextResponse.json(
      { error: 'فشل في استعادة البيانات: ' + (error.message || 'خطأ غير معروف') },
      { status: 500 }
    );
  }
}
