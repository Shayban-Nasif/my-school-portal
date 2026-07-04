"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import {
  getStudentAssignments,
  getStudentSubmission,
  getStudentExams,
  getStudentExamSubmission,
  getMilestones,
} from "@/lib/firebase/firestore";
import { Assignment, Submission, Exam, ExamSubmission, Milestone } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { formatDate, toDate } from "@/lib/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { TrendingUp, Flag, Star } from "lucide-react";

export default function StudentProgressPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [assignments, setAssignments] = useState<{ a: Assignment; s: Submission | null }[]>([]);
  const [exams, setExams] = useState<{ e: Exam; s: ExamSubmission | null }[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);

  useEffect(() => {
    if (!appUser) return;
    getStudentAssignments(appUser.uid).then(async (asgns) => {
      const result = [];
      for (const a of asgns) {
        const s = await getStudentSubmission(a.id, appUser.uid);
        result.push({ a, s });
      }
      setAssignments(result);
    });
    getStudentExams(appUser.uid).then(async (examList) => {
      const result = [];
      for (const e of examList) {
        const s = await getStudentExamSubmission(e.id, appUser.uid);
        result.push({ e, s });
      }
      setExams(result);
    });
  }, [appUser]);

  useEffect(() => {
    if (!appUser || !classes.length) return;
    getMilestones(classes[0].id, appUser.uid).then(setMilestones);
  }, [appUser, classes]);

  const submitted = assignments.filter((x) => x.s && x.s.status !== "pending").length;
  const graded = assignments.filter((x) => x.s?.status === "graded").length;
  const avgAssignment =
    graded > 0
      ? Math.round(
          assignments
            .filter((x) => x.s?.status === "graded" && x.s.score !== null)
            .reduce((sum, x) => sum + (x.s!.score! / x.a.maxScore) * 100, 0) / graded
        )
      : 0;

  const gradedExams = exams.filter((x) => x.s?.status === "graded");
  const avgExam =
    gradedExams.length > 0
      ? Math.round(
          gradedExams.reduce((sum, x) => sum + ((x.s!.score ?? 0) / x.e.maxScore) * 100, 0) /
            gradedExams.length
        )
      : 0;

  const achieved = milestones.filter((m) => m.status === "achieved").length;
  const overallPct = assignments.length > 0 ? Math.round((submitted / assignments.length) * 100) : 0;

  // Chart data — exam scores over time
  const examChartData = gradedExams
    .sort((a, b) => {
      const da = toDate(a.e.endDate as unknown as Date)?.getTime() ?? 0;
      const db = toDate(b.e.endDate as unknown as Date)?.getTime() ?? 0;
      return da - db;
    })
    .map((x) => ({
      name: x.e.title.slice(0, 12),
      score: Math.round(((x.s!.score ?? 0) / x.e.maxScore) * 100),
    }));

  // Assignment score bar chart
  const assignmentChartData = assignments
    .filter((x) => x.s?.status === "graded" && x.s.score !== null)
    .slice(-8)
    .map((x) => ({
      name: x.a.title.slice(0, 10),
      score: Math.round((x.s!.score! / x.a.maxScore) * 100),
    }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Progress</h1>
        <p className="text-gray-500 text-sm mt-1">Track your academic journey</p>
      </div>

      {/* Summary bars */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-purple-500" />Overview</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ProgressBar value={overallPct} label="Assignments Submitted" />
          {assignments.length > 0 && (
            <ProgressBar value={avgAssignment} label="Average Assignment Score" />
          )}
          {exams.length > 0 && (
            <ProgressBar value={avgExam} label="Average Exam Score" />
          )}
          {milestones.length > 0 && (
            <ProgressBar value={achieved} max={milestones.length} label={`Milestones (${achieved}/${milestones.length})`} />
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {examChartData.length > 1 && (
          <Card>
            <CardHeader><CardTitle>Exam Scores Over Time</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={examChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v) => [`${v}%`, "Score"]} />
                  <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2} dot={{ fill: "#7c3aed" }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {assignmentChartData.length > 1 && (
          <Card>
            <CardHeader><CardTitle>Assignment Scores</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={assignmentChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v) => [`${v}%`, "Score"]} />
                  <Bar dataKey="score" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Milestones timeline */}
      {milestones.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Flag className="w-5 h-5 text-orange-500" />Milestone Timeline</CardTitle></CardHeader>
          <CardContent>
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gray-200" />
              <div className="flex flex-col gap-4">
                {milestones.map((m) => (
                  <div key={m.id} className="flex items-start gap-4 pl-12 relative">
                    <div className={`absolute left-3.5 w-3 h-3 rounded-full border-2 border-white shadow-sm ${
                      m.status === "achieved" ? "bg-green-500" : m.status === "in_progress" ? "bg-yellow-400" : "bg-gray-300"
                    }`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-gray-900 text-sm">{m.title}</p>
                        <Badge variant={m.status === "achieved" ? "success" : m.status === "in_progress" ? "warning" : "outline"}>
                          {m.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{m.category} · Due {formatDate(m.targetDate as unknown as Date)}</p>
                      {m.description && <p className="text-xs text-gray-400 mt-1">{m.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Graded assignments list */}
      {graded > 0 && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Star className="w-5 h-5 text-yellow-500" />Graded Assignments</CardTitle></CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Assignment</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Score</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {assignments
                  .filter((x) => x.s?.status === "graded")
                  .map(({ a, s }) => (
                    <tr key={a.id}>
                      <td className="px-6 py-3 font-medium text-gray-900">{a.title}</td>
                      <td className="px-6 py-3">
                        <span className={`font-semibold ${((s!.score! / a.maxScore) * 100) >= 80 ? "text-green-600" : ((s!.score! / a.maxScore) * 100) >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                          {s!.score}/{a.maxScore} ({Math.round((s!.score! / a.maxScore) * 100)}%)
                        </span>
                      </td>
                      <td className="px-6 py-3 text-gray-500 text-xs">{s!.feedback || "—"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
