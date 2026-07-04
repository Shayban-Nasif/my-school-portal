"use client";

import { useEffect, useState } from "react";
import { useClasses } from "@/lib/hooks/useClass";
import {
  getAllStudents,
  getStudentAssignments,
  getStudentSubmission,
  getStudentExams,
  getStudentExamSubmission,
  getMilestones,
} from "@/lib/firebase/firestore";
import { AppUser, StudentProgress } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Users } from "lucide-react";

export default function TeacherProgressPage() {
  const { classes } = useClasses();
  const [students, setStudents] = useState<AppUser[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, StudentProgress>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { getAllStudents().then(setStudents); }, []);

  useEffect(() => {
    if (!students.length || !classes.length) return;
    const classId = classes[0].id;

    Promise.all(
      students.map(async (s) => {
        const [asgns, exams, milestones] = await Promise.all([
          getStudentAssignments(s.uid),
          getStudentExams(s.uid),
          getMilestones(classId, s.uid),
        ]);

        let submittedCount = 0;
        let gradedCount = 0;
        let totalAScore = 0;

        for (const a of asgns) {
          const sub = await getStudentSubmission(a.id, s.uid);
          if (sub && sub.status !== "pending") submittedCount++;
          if (sub?.status === "graded" && sub.score !== null) {
            gradedCount++;
            totalAScore += (sub.score / a.maxScore) * 100;
          }
        }

        let completedExams = 0;
        let totalEScore = 0;
        for (const e of exams) {
          const sub = await getStudentExamSubmission(e.id, s.uid);
          if (sub?.status === "graded" && sub.score !== null) {
            completedExams++;
            totalEScore += (sub.score / e.maxScore) * 100;
          }
        }

        const achieved = milestones.filter((m) => m.status === "achieved").length;
        const overallProgress = asgns.length > 0
          ? Math.round((submittedCount / asgns.length) * 100) : 0;

        const prog: StudentProgress = {
          studentId: s.uid,
          studentName: s.displayName,
          totalAssignments: asgns.length,
          submittedAssignments: submittedCount,
          gradedAssignments: gradedCount,
          averageAssignmentScore: gradedCount > 0 ? Math.round(totalAScore / gradedCount) : 0,
          totalExams: exams.length,
          completedExams,
          averageExamScore: completedExams > 0 ? Math.round(totalEScore / completedExams) : 0,
          milestonesTotal: milestones.length,
          milestonesAchieved: achieved,
          overallProgress,
        };
        return [s.uid, prog] as [string, StudentProgress];
      })
    ).then((entries) => {
      setProgressMap(Object.fromEntries(entries));
      setLoading(false);
    });
  }, [students, classes]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Progress Overview</h1>
        <p className="text-gray-500 text-sm mt-1">Track all students' academic progress</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
      ) : students.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <Users className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500">No students enrolled yet</p>
        </CardContent></Card>
      ) : (
        <div className="flex flex-col gap-4">
          {students.map((s) => {
            const p = progressMap[s.uid];
            if (!p) return null;
            return (
              <Card key={s.uid}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-sm">
                        {s.displayName?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{s.displayName}</p>
                        <p className="text-xs text-gray-500">{s.email}</p>
                      </div>
                    </div>
                    <Badge variant={p.overallProgress >= 80 ? "success" : p.overallProgress >= 50 ? "warning" : "danger"}>
                      {p.overallProgress}% overall
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-xs text-gray-500 mb-1">Assignments</p>
                      <p className="font-bold text-gray-900">{p.submittedAssignments}/{p.totalAssignments}</p>
                      <p className="text-xs text-gray-400">submitted</p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-xs text-gray-500 mb-1">Avg Assignment Score</p>
                      <p className={`font-bold ${p.averageAssignmentScore >= 80 ? "text-green-600" : p.averageAssignmentScore >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                        {p.averageAssignmentScore}%
                      </p>
                      <p className="text-xs text-gray-400">{p.gradedAssignments} graded</p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-xs text-gray-500 mb-1">Avg Exam Score</p>
                      <p className={`font-bold ${p.averageExamScore >= 80 ? "text-green-600" : p.averageExamScore >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                        {p.averageExamScore > 0 ? `${p.averageExamScore}%` : "—"}
                      </p>
                      <p className="text-xs text-gray-400">{p.completedExams}/{p.totalExams} exams</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <ProgressBar value={p.overallProgress} label="Submission Rate" />
                    {p.milestonesTotal > 0 && (
                      <ProgressBar value={p.milestonesAchieved} max={p.milestonesTotal} label={`Milestones (${p.milestonesAchieved}/${p.milestonesTotal})`} />
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
