import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const results = await db.result.findMany({
      include: {
        sheet: true,
        model: {
          include: {
            exam: { include: { bank: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Summary stats
    const allResults = results.map(r => r.percentage || 0);
    const totalResults = allResults.length;
    const avg = totalResults > 0 ? allResults.reduce((a, b) => a + b, 0) / totalResults : 0;
    const excellent = allResults.filter(p => p >= 90).length;
    const good = allResults.filter(p => p >= 75 && p < 90).length;
    const fair = allResults.filter(p => p >= 60 && p < 75).length;
    const poor = allResults.filter(p => p < 60).length;

    // Pass rate (60%+)
    const passRate = totalResults > 0 ? Math.round((allResults.filter(p => p >= 60).length / totalResults) * 100 * 10) / 10 : 0;

    // --- Top Student ---
    const studentScoreMap: Record<string, { name: string; totalPct: number; count: number }> = {};
    for (const r of results) {
      const name = r.studentName || r.sheet?.studentName || 'بدون اسم';
      if (!studentScoreMap[name]) {
        studentScoreMap[name] = { name, totalPct: 0, count: 0 };
      }
      studentScoreMap[name].totalPct += (r.percentage || 0);
      studentScoreMap[name].count++;
    }

    const studentsArr = Object.values(studentScoreMap).map(s => ({
      name: s.name,
      avgScore: s.count > 0 ? Math.round(s.totalPct / s.count * 10) / 10 : 0,
      count: s.count,
    }));

    studentsArr.sort((a, b) => b.avgScore - a.avgScore);
    const topStudent = studentsArr.length > 0
      ? { name: studentsArr[0].name, avgScore: studentsArr[0].avgScore }
      : { name: '-', avgScore: 0 };

    // --- Weakest Subject ---
    const subjectScoreMap: Record<string, { totalPct: number; count: number }> = {};
    for (const r of results) {
      const subject = r.model?.exam?.bank?.subject || 'غير محدد';
      if (!subjectScoreMap[subject]) {
        subjectScoreMap[subject] = { totalPct: 0, count: 0 };
      }
      subjectScoreMap[subject].totalPct += (r.percentage || 0);
      subjectScoreMap[subject].count++;
    }

    const subjectsArr = Object.entries(subjectScoreMap).map(([subject, data]) => ({
      subject,
      avgScore: data.count > 0 ? Math.round(data.totalPct / data.count * 10) / 10 : 0,
      count: data.count,
    }));

    subjectsArr.sort((a, b) => a.avgScore - b.avgScore);
    const weakestSubject = subjectsArr.length > 0
      ? { subject: subjectsArr[0].subject, avgScore: subjectsArr[0].avgScore }
      : { subject: '-', avgScore: 0 };

    // --- Class Comparison ---
    // We group results by student → classSection
    // First, find students with results, then group by their classSection
    const studentNames = new Set(
      results.map(r => r.studentName || r.sheet?.studentName).filter(Boolean) as string[]
    );

    const students = await db.student.findMany({
      where: { name: { in: Array.from(studentNames) } },
      include: { classSection: true },
    });

    const studentToSection = new Map<string, string | null>();
    for (const s of students) {
      studentToSection.set(s.name, s.classSectionId);
    }

    // Group all class sections (even those with no results)
    const allSections = await db.classSection.findMany({
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    });

    // Build section result map: sectionId -> results
    const sectionResultsMap: Record<string, { percentages: number[]; totalResults: number }> = {};

    // Initialize all sections
    for (const section of allSections) {
      sectionResultsMap[section.id] = { percentages: [], totalResults: 0 };
    }

    // Also add "unclassified" for results without a matching student
    sectionResultsMap['__unclassified__'] = { percentages: [], totalResults: 0 };

    for (const r of results) {
      const studentName = r.studentName || r.sheet?.studentName;
      const sectionId = studentName ? studentToSection.get(studentName) : null;

      if (sectionId && sectionResultsMap[sectionId]) {
        sectionResultsMap[sectionId].percentages.push(r.percentage || 0);
        sectionResultsMap[sectionId].totalResults++;
      } else if (studentName) {
        // Student exists but no section - add to unclassified
        sectionResultsMap['__unclassified__'].percentages.push(r.percentage || 0);
        sectionResultsMap['__unclassified__'].totalResults++;
      } else {
        // No student name at all
        sectionResultsMap['__unclassified__'].percentages.push(r.percentage || 0);
        sectionResultsMap['__unclassified__'].totalResults++;
      }
    }

    const classComparison = allSections.map(section => {
      const data = sectionResultsMap[section.id];
      const pcts = data.percentages;
      const avgScore = pcts.length > 0 ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10 : 0;
      const passCount = pcts.filter(p => p >= 60).length;
      const passRate = pcts.length > 0 ? Math.round((passCount / pcts.length) * 100 * 10) / 10 : 0;
      const uniqueStudents = new Set<string>();

      // Count unique students with results in this section
      for (const r of results) {
        const studentName = r.studentName || r.sheet?.studentName;
        if (!studentName) continue;
        const sId = studentToSection.get(studentName);
        if (sId === section.id) {
          uniqueStudents.add(studentName);
        }
      }

      return {
        sectionId: section.id,
        sectionName: `${section.grade} - ${section.name}`,
        grade: section.grade,
        studentCount: uniqueStudents.size,
        avgScore,
        passRate,
        totalResults: data.totalResults,
      };
    }).filter(c => c.totalResults > 0);

    // Add unclassified if there are results
    const unclassData = sectionResultsMap['__unclassified__'];
    if (unclassData.totalResults > 0) {
      const pcts = unclassData.percentages;
      const avgScore = pcts.length > 0 ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10 : 0;
      const passCount = pcts.filter(p => p >= 60).length;
      const passRate = pcts.length > 0 ? Math.round((passCount / pcts.length) * 100 * 10) / 10 : 0;

      classComparison.push({
        sectionId: '__unclassified__',
        sectionName: 'غير مصنف',
        grade: '-',
        studentCount: 0,
        avgScore,
        passRate,
        totalResults: unclassData.totalResults,
      });
    }

    return NextResponse.json({
      average: Math.round(avg * 100) / 100,
      totalStudents: totalResults,
      excellent,
      good,
      fair,
      poor,
      passRate,
      topStudent,
      weakestSubject,
      classComparison,
      results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
