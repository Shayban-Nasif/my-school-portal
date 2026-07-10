"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  getExamById,
  getStudentExamSubmission,
  startExamSubmission,
  submitExam,
  gradeExamSubmission,
} from "@/lib/firebase/firestore";
import { uploadFile, examAnswerPath } from "@/lib/firebase/storage";
import { Exam, ExamSubmission, ExamAnswer } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatDate, toDate } from "@/lib/utils";
import { Clock, CheckCircle, Star } from "lucide-react";

function useRealId() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  if (params?.id && params.id !== "_") return params.id;
  const segments = pathname.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "_";
}

export default function TakeExamPage() {
  const id = useRealId();
  const { appUser } = useAuth();
  const router = useRouter();

  const [exam, setExam] = useState<Exam | null>(null);
  const [submission, setSubmission] = useState<ExamSubmission | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!appUser || !id || id === "_") return;
    setLoading(true);
    Promise.all([
      getExamById(id),
      getStudentExamSubmission(id, appUser.uid),
    ]).then(([examData, sub]) => {
      setExam(examData);
      setSubmission(sub);
      if (sub?.answers) {
        const map: Record<string, string> = {};
        sub.answers.forEach((a) => { map[a.questionId] = a.value; });
        setAnswers(map);
      }
      if (sub?.status === "in_progress" && examData) {
        const started = toDate(sub.startedAt as unknown as Date);
        if (started) {
          const elapsed = Math.floor((Date.now() - started.getTime()) / 1000);
          const remaining = examData.durationMinutes * 60 - elapsed;
          setTimeLeft(Math.max(0, remaining));
        }
      }
      setLoading(false);
    }).catch((err) => {
      console.error("Failed to load exam:", err);
      setError("Failed to load exam. Please try again.");
      setLoading(false);
    });
  }, [id, appUser]);

  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) { handleSubmit(); return; }
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) { handleSubmit(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timeLeft === null ? null : "running"]);

  async function handleStart() {
    if (!appUser || !exam) return;
    const subId = await startExamSubmission(id, appUser.uid, appUser.displayName);
    setSubmission({ id: subId, examId: id, studentId: appUser.uid, studentName: appUser.displayName, answers: [], submittedAt: null, score: null, gradedAt: null, startedAt: new Date(), status: "in_progress" });
    setTimeLeft(exam.durationMinutes * 60);
  }

  async function handleSubmit() {
    if (!submission || !exam || !appUser) return;
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const finalAnswers: ExamAnswer[] = [];
      for (const q of exam.questions) {
        const val = answers[q.id] ?? "";
        let fileUrl: string | undefined;
        if (q.type === "file_upload" && files[q.id]) {
          const path = examAnswerPath(id, appUser.uid, q.id, files[q.id].name);
          fileUrl = await uploadFile(path, files[q.id]);
        }
        finalAnswers.push({ questionId: q.id, value: val, fileUrl });
      }
      await submitExam(submission.id, finalAnswers);

      // Auto-grade immediately if all questions are MCQ or True/False
      const allAutoGradeable = exam.questions.every(
        (q) => q.type === "mcq" || q.type === "true_false"
      );
      if (allAutoGradeable) {
        let score = 0;
        for (const q of exam.questions) {
          const ans = finalAnswers.find((a) => a.questionId === q.id);
          if (ans?.value === q.correctAnswer) score += q.points;
        }
        await gradeExamSubmission(submission.id, score);
        setSubmission((prev) =>
          prev ? { ...prev, answers: finalAnswers, status: "graded", submittedAt: new Date(), score } : prev
        );
      } else {
        setSubmission((prev) =>
          prev ? { ...prev, answers: finalAnswers, status: "submitted", submittedAt: new Date() } : prev
        );
      }
    } catch (err) {
      console.error("Failed to submit exam:", err);
      alert("Submission failed. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function formatTime(secs: number) {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" /></div>;
  if (error) return <p className="text-red-500">{error}</p>;
  if (!exam) return <p className="text-gray-500">Exam not found.</p>;

  const isGraded = submission?.status === "graded";
  const isSubmitted = submission?.status === "submitted";
  const inProgress = submission?.status === "in_progress";
  const notStarted = !submission;
  const needsManualGrade = exam.questions.some(
    (q) => q.type === "short_answer" || q.type === "file_upload"
  );

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
          <p className="text-gray-500 text-sm mt-1">{exam.questions.length} questions · {exam.maxScore} pts · {exam.durationMinutes} min</p>
        </div>
        {inProgress && timeLeft !== null && (
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg ${timeLeft < 300 ? "bg-red-100 text-red-700" : "bg-purple-100 text-purple-700"}`}>
            <Clock className="w-5 h-5" />
            {formatTime(timeLeft)}
          </div>
        )}
      </div>

      {/* Grade result */}
      {isGraded && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="py-4 flex items-center gap-3">
            <Star className="w-6 h-6 text-green-600" />
            <div>
              <p className="font-semibold text-green-800 text-lg">{submission.score} / {exam.maxScore}</p>
              <p className="text-sm text-green-700">Exam graded</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Not started */}
      {notStarted && (
        <Card>
          <CardContent className="py-8 flex flex-col items-center gap-4">
            <p className="text-gray-600 text-center">You have <strong>{exam.durationMinutes} minutes</strong> to complete this exam. The timer starts when you click Start.</p>
            <p className="text-sm text-gray-400">Available: {formatDate(exam.startDate as unknown as Date)} – {formatDate(exam.endDate as unknown as Date)}</p>
            <Button onClick={handleStart} className="bg-purple-600 hover:bg-purple-700 px-8">
              Start Exam
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Submitted (awaiting manual grading) */}
      {isSubmitted && !inProgress && (
        <Card>
          <CardContent className="py-6 flex flex-col items-center gap-3">
            <CheckCircle className="w-10 h-10 text-green-500" />
            <p className="font-semibold text-gray-800">Exam Submitted</p>
            {needsManualGrade && (
              <p className="text-sm text-gray-500">Waiting for teacher to review your written answers.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Questions */}
      {inProgress && (
        <div className="flex flex-col gap-4">
          {exam.questions.map((q, qi) => (
            <Card key={q.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">Q{qi + 1}: {q.text}</CardTitle>
                  <Badge variant="outline">{q.points} pt{q.points !== 1 ? "s" : ""}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                {q.type === "mcq" && (
                  <div className="flex flex-col gap-2">
                    {(q.options ?? []).map((opt, oi) => (
                      <label key={oi} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${answers[q.id] === String(oi) ? "border-purple-500 bg-purple-50" : "border-gray-200 hover:bg-gray-50"}`}>
                        <input type="radio" name={`q-${q.id}`} value={String(oi)} checked={answers[q.id] === String(oi)} onChange={() => setAnswers((p) => ({ ...p, [q.id]: String(oi) }))} className="text-purple-600" />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {q.type === "true_false" && (
                  <div className="flex gap-4">
                    {["true", "false"].map((v) => (
                      <label key={v} className={`flex items-center gap-2 px-6 py-3 rounded-xl border cursor-pointer transition-colors ${answers[q.id] === v ? "border-purple-500 bg-purple-50" : "border-gray-200 hover:bg-gray-50"}`}>
                        <input type="radio" name={`q-${q.id}`} value={v} checked={answers[q.id] === v} onChange={() => setAnswers((p) => ({ ...p, [q.id]: v }))} className="text-purple-600" />
                        <span className="capitalize font-medium">{v}</span>
                      </label>
                    ))}
                  </div>
                )}
                {q.type === "short_answer" && (
                  <Textarea value={answers[q.id] ?? ""} onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))} placeholder="Write your answer here…" rows={4} />
                )}
                {q.type === "file_upload" && (
                  <input type="file" onChange={(e) => e.target.files?.[0] && setFiles((p) => ({ ...p, [q.id]: e.target.files![0] }))} className="text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-purple-50 file:text-purple-600 hover:file:bg-purple-100 cursor-pointer" />
                )}
              </CardContent>
            </Card>
          ))}

          <Button onClick={handleSubmit} loading={submitting} size="lg" className="w-full bg-purple-600 hover:bg-purple-700">
            <CheckCircle className="w-5 h-5" />
            Submit Exam
          </Button>
        </div>
      )}
    </div>
  );
}
