"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { getExamById, getExamSubmissions, gradeExamSubmission, getAllStudents } from "@/lib/firebase/firestore";
import { Exam, ExamSubmission, AppUser, Question } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatRelative, toDate } from "@/lib/utils";
import { CheckCircle, Clock, Download } from "lucide-react";

function useRealId() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  if (params?.id && params.id !== "_") return params.id;
  const segments = pathname.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "_";
}

export default function ExamDetailPage() {
  const id = useRealId();
  const [exam, setExam] = useState<Exam | null>(null);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState<ExamSubmission | null>(null);
  const [manualScores, setManualScores] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id || id === "_") return;
    setLoading(true);
    Promise.all([getExamById(id), getAllStudents(), getExamSubmissions(id)]).then(([examData, stds, subs]) => {
      setExam(examData);
      setStudents(stds);
      setSubmissions(subs);
      setLoading(false);
    }).catch((err) => {
      console.error("Failed to load exam:", err);
      setLoading(false);
    });
  }, [id]);

  function autoScore(sub: ExamSubmission, questions: Question[]): number {
    let score = 0;
    for (const q of questions) {
      if (q.type !== "mcq" && q.type !== "true_false") continue;
      const answer = sub.answers.find((a) => a.questionId === q.id);
      if (answer?.value === q.correctAnswer) score += q.points;
    }
    return score;
  }

  async function handleGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewing || !exam) return;
    setSaving(true);
    try {
      const auto = autoScore(reviewing, exam.questions);
      const manual = Object.values(manualScores).reduce((a, b) => a + b, 0);
      const total = auto + manual;
      await gradeExamSubmission(reviewing.id, total);
      setSubmissions((prev) =>
        prev.map((s) => s.id === reviewing.id ? { ...s, score: total, status: "graded" } : s)
      );
      setReviewing(null);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{exam?.title ?? "Exam"}</h1>
        <p className="text-gray-500 text-sm mt-1">{exam?.questions.length} questions · {exam?.maxScore} pts · {exam?.durationMinutes} min</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="flex items-center gap-3 py-4">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <div><p className="text-xl font-bold">{submissions.filter((s) => s.status === "graded").length}</p><p className="text-xs text-gray-500">Graded</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 py-4">
          <Clock className="w-5 h-5 text-orange-500" />
          <div><p className="text-xl font-bold">{submissions.filter((s) => s.status === "submitted").length}</p><p className="text-xs text-gray-500">Pending</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 py-4">
          <div className="w-5 h-5 bg-gray-300 rounded-full" />
          <div><p className="text-xl font-bold">{(exam?.assignedTo.length ?? 0) - submissions.length}</p><p className="text-xs text-gray-500">Not started</p></div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Student Results</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[500px]">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Student</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Submitted</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Score</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {students.filter((s) => exam?.assignedTo.includes(s.uid)).map((student) => {
                const sub = submissions.find((s) => s.studentId === student.uid);
                return (
                  <tr key={student.uid}>
                    <td className="px-6 py-3 font-medium">{student.displayName}</td>
                    <td className="px-6 py-3">
                      {!sub ? <Badge variant="outline">Not started</Badge>
                        : sub.status === "graded" ? <Badge variant="success">Graded</Badge>
                        : <Badge variant="warning">Submitted</Badge>}
                    </td>
                    <td className="px-6 py-3 text-gray-500 text-xs">{sub ? formatRelative(sub.submittedAt) : "—"}</td>
                    <td className="px-6 py-3 font-semibold">{sub?.status === "graded" ? `${sub.score}/${exam?.maxScore}` : "—"}</td>
                    <td className="px-6 py-3 text-right">
                      {sub && sub.status === "submitted" && (
                        <Button size="sm" onClick={() => { setReviewing(sub); setManualScores({}); }}>Grade</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {students.filter((s) => exam?.assignedTo.includes(s.uid)).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No students assigned</td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>

      {/* Grade modal */}
      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title={`Grade — ${reviewing?.studentName}`} size="xl">
        {reviewing && exam && (
          <form onSubmit={handleGrade} className="flex flex-col gap-4">
            {exam.questions.map((q, qi) => {
              const answer = reviewing.answers.find((a) => a.questionId === q.id);
              const isAuto = q.type === "mcq" || q.type === "true_false";
              const correct = isAuto && answer?.value === q.correctAnswer;
              return (
                <div key={q.id} className={`border rounded-xl p-4 ${isAuto ? (correct ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50") : "border-gray-200"}`}>
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-sm font-medium text-gray-800">Q{qi + 1}: {q.text}</p>
                    <span className="text-xs text-gray-400">{q.points} pts</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    <strong>Answer:</strong> {answer?.value ?? <em>No answer</em>}
                  </p>
                  {isAuto && (
                    <p className={`text-xs mt-1 font-medium ${correct ? "text-green-600" : "text-red-600"}`}>
                      {correct ? `✓ Correct (+${q.points})` : `✗ Incorrect (correct: ${q.correctAnswer})`}
                    </p>
                  )}
                  {q.type === "file_upload" && answer?.fileUrl && (
                    <a href={answer.fileUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block">
                      <Button type="button" size="sm" variant="outline"><Download className="w-3.5 h-3.5" />View File</Button>
                    </a>
                  )}
                  {!isAuto && (
                    <Input
                      label={`Score (0–${q.points})`}
                      type="number"
                      min="0"
                      max={String(q.points)}
                      className="mt-2"
                      value={String(manualScores[q.id] ?? 0)}
                      onChange={(e) => setManualScores((p) => ({ ...p, [q.id]: parseFloat(e.target.value) || 0 }))}
                    />
                  )}
                </div>
              );
            })}
            <p className="text-sm font-semibold text-gray-800">
              Auto-scored: {autoScore(reviewing, exam.questions)} pts · Manual: {Object.values(manualScores).reduce((a, b) => a + b, 0)} pts · Total: {autoScore(reviewing, exam.questions) + Object.values(manualScores).reduce((a, b) => a + b, 0)} / {exam.maxScore}
            </p>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setReviewing(null)} className="flex-1">Cancel</Button>
              <Button type="submit" loading={saving} className="flex-1">Save Grade</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
