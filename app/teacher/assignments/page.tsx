"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import {
  getAssignments,
  createAssignment,
  getSubmissions,
  getAllStudents,
} from "@/lib/firebase/firestore";
import { Assignment, AppUser, SubmissionType } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/utils";
import { Plus, ClipboardList, Users, ChevronRight } from "lucide-react";
import Link from "next/link";

const submissionTypeOptions = [
  { value: "upload", label: "File Upload" },
  { value: "online", label: "Online (text)" },
  { value: "both", label: "Either" },
];

export default function TeacherAssignmentsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [submissionCounts, setSubmissionCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [submissionType, setSubmissionType] = useState<SubmissionType>("upload");
  const [maxScore, setMaxScore] = useState("100");
  const [assignedTo, setAssignedTo] = useState<string[]>([]);

  const classId = classes[0]?.id;

  useEffect(() => {
    getAllStudents().then(setStudents);
  }, []);

  useEffect(() => {
    if (!classId) return;
    getAssignments(classId).then(async (asgns) => {
      setAssignments(asgns);
      const counts: Record<string, number> = {};
      for (const a of asgns) {
        const subs = await getSubmissions(a.id);
        counts[a.id] = subs.filter((s) => s.status !== "pending").length;
      }
      setSubmissionCounts(counts);
      setLoading(false);
    });
  }, [classId]);

  function resetForm() {
    setTitle(""); setDescription(""); setDueDate("");
    setSubmissionType("upload"); setMaxScore("100"); setAssignedTo([]);
  }

  function toggleStudent(uid: string) {
    setAssignedTo((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!classId || !appUser) return;
    setSaving(true);
    try {
      const id = await createAssignment({
        classId,
        title,
        description,
        assignedTo: assignedTo.length ? assignedTo : students.map((s) => s.uid),
        dueDate: new Date(dueDate),
        submissionType,
        attachments: [],
        maxScore: parseInt(maxScore),
        createdAt: new Date(),
        createdBy: appUser.uid,
      });
      setAssignments((prev) => [
        {
          id,
          classId,
          title,
          description,
          assignedTo: assignedTo.length ? assignedTo : students.map((s) => s.uid),
          dueDate: new Date(dueDate),
          submissionType,
          attachments: [],
          maxScore: parseInt(maxScore),
          createdAt: new Date(),
          createdBy: appUser.uid,
        },
        ...prev,
      ]);
      resetForm();
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-gray-500 text-sm mt-1">Create and manage student assignments</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" />
          New Assignment
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : assignments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <ClipboardList className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500 font-medium">No assignments yet</p>
            <Button onClick={() => setShowModal(true)} size="sm">Create first assignment</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {assignments.map((a) => {
            const now = new Date();
            const due = new Date(a.dueDate as unknown as string);
            const overdue = due < now;
            const subCount = submissionCounts[a.id] ?? 0;
            return (
              <Link key={a.id} href={`/teacher/assignments/${a.id}`} className="block">
                <Card className="hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer">
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center flex-shrink-0">
                      <ClipboardList className="w-5 h-5 text-indigo-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{a.title}</h3>
                      <p className="text-sm text-gray-500 line-clamp-1">{a.description}</p>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        <span className={`text-xs ${overdue ? "text-red-500" : "text-gray-400"}`}>
                          Due {formatDate(a.dueDate as unknown as Date)}
                        </span>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {a.assignedTo.length} student{a.assignedTo.length !== 1 ? "s" : ""}
                        </span>
                        <Badge variant={subCount > 0 ? "success" : "outline"}>
                          {subCount} submitted
                        </Badge>
                        <Badge variant="default">{a.submissionType}</Badge>
                        <Badge variant="outline">{a.maxScore} pts</Badge>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                </CardContent>
              </Card>
              </Link>
            );
          })}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="New Assignment" size="lg">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Unit 1 Worksheet"
            required
          />
          <Textarea
            label="Instructions"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what students need to do"
            rows={3}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
            <Input
              label="Max Score"
              type="number"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              min="1"
            />
          </div>
          <Select
            label="Submission Type"
            value={submissionType}
            onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
            options={submissionTypeOptions}
          />
          {students.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Assign To <span className="text-gray-400 font-normal">(leave blank = all students)</span>
              </label>
              <div className="flex flex-col gap-2">
                {students.map((s) => (
                  <label key={s.uid} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={assignedTo.includes(s.uid) || assignedTo.length === 0}
                      onChange={() => toggleStudent(s.uid)}
                      className="rounded border-gray-300 text-indigo-600"
                    />
                    <span className="text-sm text-gray-700">{s.displayName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="flex-1">
              Create Assignment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
