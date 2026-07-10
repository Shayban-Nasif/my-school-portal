"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { getAssignmentById, getSubmissions, gradeSubmission, getAllStudents } from "@/lib/firebase/firestore";
import { Assignment, Submission, AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate, formatRelative } from "@/lib/utils";
import { Download, Star, Users, CheckCircle, Clock } from "lucide-react";

function useRealId() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  if (params?.id && params.id !== "_") return params.id;
  const segments = pathname.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "_";
}

export default function AssignmentDetailPage() {
  const id = useRealId();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [grading, setGrading] = useState<Submission | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id || id === "_") return;
    setLoading(true);
    Promise.all([
      getAssignmentById(id),
      getAllStudents(),
      getSubmissions(id),
    ]).then(([asgn, stds, subs]) => {
      setAssignment(asgn);
      setStudents(stds);
      setSubmissions(subs);
      setLoading(false);
    }).catch((err) => {
      console.error("Failed to load assignment:", err);
      setLoading(false);
    });
  }, [id]);

  async function handleGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!grading) return;
    setSaving(true);
    try {
      await gradeSubmission(grading.id, parseFloat(score), feedback);
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === grading.id
            ? { ...s, score: parseFloat(score), feedback, status: "graded" }
            : s
        )
      );
      setGrading(null);
      setScore("");
      setFeedback("");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {assignment?.title ?? "Assignment"}
        </h1>
        <p className="text-gray-500 text-sm mt-1">{assignment?.description}</p>
        {assignment && (
          <p className="text-xs text-gray-400 mt-1">Due {formatDate(assignment.dueDate as unknown as Date)}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <Users className="w-5 h-5 text-blue-500" />
            <div><p className="text-xl font-bold">{submissions.length}</p><p className="text-xs text-gray-500">Submitted</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <div><p className="text-xl font-bold">{submissions.filter((s) => s.status === "graded").length}</p><p className="text-xs text-gray-500">Graded</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <Clock className="w-5 h-5 text-orange-500" />
            <div><p className="text-xl font-bold">{submissions.filter((s) => s.status === "submitted").length}</p><p className="text-xs text-gray-500">Pending</p></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Submissions</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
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
              {students.filter((s) => assignment?.assignedTo.includes(s.uid)).map((student) => {
                const sub = submissions.find((s) => s.studentId === student.uid);
                return (
                  <tr key={student.uid}>
                    <td className="px-6 py-3 font-medium text-gray-900">{student.displayName}</td>
                    <td className="px-6 py-3">
                      {!sub ? <Badge variant="outline">Not submitted</Badge>
                        : sub.status === "graded" ? <Badge variant="success">Graded</Badge>
                        : <Badge variant="warning">Submitted</Badge>}
                    </td>
                    <td className="px-6 py-3 text-gray-500 text-xs">{sub ? formatRelative(sub.submittedAt) : "—"}</td>
                    <td className="px-6 py-3">
                      {sub?.status === "graded" ? (
                        <span className="font-semibold text-green-700">{sub.score}/{assignment?.maxScore}</span>
                      ) : "—"}
                    </td>
                    <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                      {sub && sub.status !== "graded" && (
                        <Button size="sm" onClick={() => { setGrading(sub); setScore(String(sub.score ?? "")); setFeedback(sub.feedback ?? ""); }}>
                          <Star className="w-3.5 h-3.5" />Grade
                        </Button>
                      )}
                      {sub?.fileUrl && (
                        <a href={sub.fileUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline"><Download className="w-3.5 h-3.5" /></Button>
                        </a>
                      )}
                      {sub?.status === "graded" && (
                        <Button size="sm" variant="ghost" onClick={() => { setGrading(sub); setScore(String(sub.score ?? "")); setFeedback(sub.feedback ?? ""); }}>Edit</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {students.filter((s) => assignment?.assignedTo.includes(s.uid)).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No students assigned</td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>

      <Modal open={!!grading} onClose={() => setGrading(null)} title={`Grade — ${grading?.studentName}`} size="md">
        {grading && (
          <form onSubmit={handleGrade} className="flex flex-col gap-4">
            {grading.textContent && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Student Answer</p>
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 max-h-40 overflow-y-auto">{grading.textContent}</div>
              </div>
            )}
            {grading.fileUrl && (
              <a href={grading.fileUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm"><Download className="w-3.5 h-3.5" />View Submitted File</Button>
              </a>
            )}
            <Input label={`Score (out of ${assignment?.maxScore})`} type="number" value={score} onChange={(e) => setScore(e.target.value)} min="0" max={String(assignment?.maxScore)} required />
            <Textarea label="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Write feedback for the student" rows={3} />
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setGrading(null)} className="flex-1">Cancel</Button>
              <Button type="submit" loading={saving} className="flex-1">Save Grade</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
