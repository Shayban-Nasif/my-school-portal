"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getMilestones, createMilestone, updateMilestoneStatus, getAllStudents } from "@/lib/firebase/firestore";
import { Milestone, MilestoneStatus, AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/utils";
import { Flag, Plus } from "lucide-react";

const statusOptions = [
  { value: "upcoming", label: "Upcoming" },
  { value: "in_progress", label: "In Progress" },
  { value: "achieved", label: "Achieved" },
];

export default function TeacherMilestonesPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [studentId, setStudentId] = useState("");

  const classId = classes[0]?.id;

  useEffect(() => { getAllStudents().then(setStudents); }, []);

  useEffect(() => {
    if (!classId) return;
    getMilestones(classId).then((data) => { setMilestones(data); setLoading(false); });
  }, [classId]);

  function resetForm() { setTitle(""); setDescription(""); setCategory(""); setTargetDate(""); setStudentId(""); }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!classId || !appUser) return;
    setSaving(true);
    try {
      const id = await createMilestone({ classId, studentId, title, description, category, targetDate: new Date(targetDate), status: "upcoming", createdAt: new Date() });
      setMilestones((prev) => [...prev, { id, classId, studentId, title, description, category, targetDate: new Date(targetDate), status: "upcoming", createdAt: new Date() }]);
      resetForm(); setShowModal(false);
    } finally { setSaving(false); }
  }

  async function handleStatusChange(id: string, status: MilestoneStatus) {
    await updateMilestoneStatus(id, status);
    setMilestones((prev) => prev.map((m) => m.id === id ? { ...m, status } : m));
  }

  const studentName = (uid: string) => students.find((s) => s.uid === uid)?.displayName ?? uid;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Milestones & Goals</h1>
          <p className="text-gray-500 text-sm mt-1">Track student goals throughout the year</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" />Add Milestone</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
      ) : milestones.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <Flag className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500 font-medium">No milestones set</p>
          <Button onClick={() => setShowModal(true)} size="sm">Set first milestone</Button>
        </CardContent></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {milestones.map((m) => (
            <Card key={m.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-start gap-4">
                  <div className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 ${m.status === "achieved" ? "bg-green-500" : m.status === "in_progress" ? "bg-yellow-400" : "bg-gray-300"}`} />
                  <div>
                    <h3 className="font-semibold text-gray-900">{m.title}</h3>
                    <p className="text-sm text-gray-500">{studentName(m.studentId)} · {m.category}</p>
                    <p className="text-xs text-gray-400">Due {formatDate(m.targetDate as unknown as Date)}</p>
                    {m.description && <p className="text-xs text-gray-500 mt-1">{m.description}</p>}
                  </div>
                </div>
                <Select
                  value={m.status}
                  onChange={(e) => handleStatusChange(m.id, e.target.value as MilestoneStatus)}
                  options={statusOptions}
                  className="w-36"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="Add Milestone" size="md">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input label="Milestone Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete Book 1" required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Reading" required />
            <Input label="Target Date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} required />
          </div>
          {students.length > 0 && (
            <Select
              label="Student"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              options={[{ value: "", label: "All students" }, ...students.map((s) => ({ value: s.uid, label: s.displayName }))]}
            />
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Add Milestone</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
