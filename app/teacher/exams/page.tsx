"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getExams, createExam, updateExamStatus, getAllStudents } from "@/lib/firebase/firestore";
import { Exam, Question, QuestionType, ExamStatus, AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/utils";
import { Plus, FileQuestion, ChevronRight, Trash2, PlusCircle } from "lucide-react";
import Link from "next/link";

const statusBadge: Record<ExamStatus, string> = {
  draft: "outline",
  published: "success",
  closed: "default",
};

const qTypeOptions = [
  { value: "mcq", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "short_answer", label: "Short Answer" },
  { value: "file_upload", label: "File Upload" },
];

function newQuestion(): Question {
  return { id: crypto.randomUUID(), type: "mcq", text: "", options: ["", "", "", ""], correctAnswer: "", points: 1 };
}

export default function TeacherExamsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [exams, setExams] = useState<Exam[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [duration, setDuration] = useState("60");
  const [questions, setQuestions] = useState<Question[]>([newQuestion()]);
  const [assignedTo, setAssignedTo] = useState<string[]>([]);

  const classId = classes[0]?.id;

  useEffect(() => { getAllStudents().then(setStudents); }, []);

  useEffect(() => {
    if (!classId) return;
    getExams(classId).then((data) => { setExams(data); setLoading(false); });
  }, [classId]);

  function addQuestion() { setQuestions((prev) => [...prev, newQuestion()]); }
  function removeQuestion(idx: number) { setQuestions((prev) => prev.filter((_, i) => i !== idx)); }

  function updateQuestion(idx: number, patch: Partial<Question>) {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function updateOption(qIdx: number, oIdx: number, val: string) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const options = [...(q.options ?? [])];
        options[oIdx] = val;
        return { ...q, options };
      })
    );
  }

  function resetForm() {
    setTitle(""); setDescription(""); setStartDate(""); setEndDate("");
    setDuration("60"); setQuestions([newQuestion()]); setAssignedTo([]);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!classId || !appUser) return;
    setSaving(true);
    try {
      const maxScore = questions.reduce((s, q) => s + q.points, 0);
      const id = await createExam({
        classId,
        title,
        description,
        assignedTo: assignedTo.length ? assignedTo : students.map((s) => s.uid),
        questions,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        durationMinutes: parseInt(duration),
        maxScore,
        status: "draft",
        createdAt: new Date(),
        createdBy: appUser.uid,
      });
      setExams((prev) => [{
        id, classId, title, description,
        assignedTo: assignedTo.length ? assignedTo : students.map((s) => s.uid),
        questions, startDate: new Date(startDate), endDate: new Date(endDate),
        durationMinutes: parseInt(duration), maxScore, status: "draft",
        createdAt: new Date(), createdBy: appUser.uid,
      }, ...prev]);
      resetForm(); setShowModal(false);
    } finally { setSaving(false); }
  }

  async function toggleStatus(exam: Exam) {
    const next: ExamStatus = exam.status === "draft" ? "published" : exam.status === "published" ? "closed" : "draft";
    await updateExamStatus(exam.id, next);
    setExams((prev) => prev.map((e) => e.id === exam.id ? { ...e, status: next } : e));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exams</h1>
          <p className="text-gray-500 text-sm mt-1">Create and manage student exams</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" />New Exam</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
      ) : exams.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <FileQuestion className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500 font-medium">No exams yet</p>
          <Button onClick={() => setShowModal(true)} size="sm">Create first exam</Button>
        </CardContent></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {exams.map((exam) => (
            <Card key={exam.id} className="hover:shadow-md hover:border-indigo-200 transition-all">
              <CardContent className="flex items-center justify-between py-4">
                <Link href={`/teacher/exams/${exam.id}`} className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FileQuestion className="w-5 h-5 text-purple-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{exam.title}</h3>
                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      <Badge variant={statusBadge[exam.status] as "default"}>{exam.status}</Badge>
                      <span className="text-xs text-gray-400">{exam.questions.length} questions · {exam.maxScore} pts</span>
                      <span className="text-xs text-gray-400">{exam.durationMinutes} min</span>
                      <span className="text-xs text-gray-400">Start {formatDate(exam.startDate as unknown as Date)}</span>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  <Button size="sm" variant="outline" onClick={(e) => { e.preventDefault(); toggleStatus(exam); }}>
                    {exam.status === "draft" ? "Publish" : exam.status === "published" ? "Close" : "Reopen"}
                  </Button>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create exam modal */}
      <Modal open={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="New Exam" size="xl">
        <form onSubmit={handleCreate} className="flex flex-col gap-5">
          <Input label="Exam Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Start Date" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            <Input label="End Date" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            <Input label="Duration (min)" type="number" value={duration} onChange={(e) => setDuration(e.target.value)} min="1" />
          </div>

          {/* Questions builder */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-800">Questions</h3>
              <Button type="button" size="sm" variant="outline" onClick={addQuestion}>
                <PlusCircle className="w-3.5 h-3.5" /> Add Question
              </Button>
            </div>
            <div className="flex flex-col gap-4">
              {questions.map((q, qi) => (
                <div key={q.id} className="border border-gray-200 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Q{qi + 1}</span>
                    {questions.length > 1 && (
                      <button type="button" onClick={() => removeQuestion(qi)} className="text-gray-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Input
                        label="Question Text"
                        value={q.text}
                        onChange={(e) => updateQuestion(qi, { text: e.target.value })}
                        placeholder="Enter question…"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Select label="Type" value={q.type} onChange={(e) => updateQuestion(qi, { type: e.target.value as QuestionType })} options={qTypeOptions} />
                      <Input label="Points" type="number" value={String(q.points)} onChange={(e) => updateQuestion(qi, { points: parseInt(e.target.value) || 1 })} min="1" />
                    </div>
                  </div>

                  {q.type === "mcq" && (
                    <div className="grid grid-cols-2 gap-2">
                      {(q.options ?? ["", "", "", ""]).map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input type="radio" name={`correct-${q.id}`} value={String(oi)} checked={q.correctAnswer === String(oi)} onChange={() => updateQuestion(qi, { correctAnswer: String(oi) })} className="text-indigo-600" />
                          <Input value={opt} onChange={(e) => updateOption(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`} className="text-sm" />
                        </div>
                      ))}
                      <p className="col-span-2 text-xs text-gray-400">Select radio = correct answer</p>
                    </div>
                  )}

                  {q.type === "true_false" && (
                    <div className="flex gap-4">
                      {["true", "false"].map((v) => (
                        <label key={v} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name={`tf-${q.id}`} value={v} checked={q.correctAnswer === v} onChange={() => updateQuestion(qi, { correctAnswer: v })} className="text-indigo-600" />
                          <span className="text-sm capitalize">{v}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-gray-500">
            Total: <strong>{questions.reduce((s, q) => s + q.points, 0)} points</strong> · {questions.length} questions
          </p>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create Exam (Draft)</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
