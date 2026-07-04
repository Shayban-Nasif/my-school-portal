"use client";

import { useEffect, useState } from "react";
import { useClasses } from "@/lib/hooks/useClass";
import { getAllStudents, createClass, addStudentToClass } from "@/lib/firebase/firestore";
import { createUser } from "@/lib/firebase/auth";
import { AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/utils";
import { Users, Plus, Mail } from "lucide-react";
import Link from "next/link";

export default function TeacherStudentsPage() {
  const { classes, loading: classLoading } = useClasses();
  const [students, setStudents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { getAllStudents().then((s) => { setStudents(s); setLoading(false); }); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const user = await createUser(email, password, name, "student");
      if (classes.length) {
        await addStudentToClass(classes[0].id, user.uid);
      }
      setStudents((prev) => [...prev, { uid: user.uid, email, displayName: name, role: "student", classIds: [], createdAt: new Date() }]);
      setShowModal(false); setName(""); setEmail(""); setPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message.replace("Firebase: ", "") : "Failed to create student");
    } finally { setSaving(false); }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-500 text-sm mt-1">Manage enrolled students</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" />Add Student</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
      ) : students.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <Users className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500 font-medium">No students yet</p>
          <Button onClick={() => setShowModal(true)} size="sm">Add first student</Button>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {students.map((s) => (
            <Card key={s.uid} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-lg">
                    {s.displayName?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{s.displayName}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" />{s.email}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setError(""); }} title="Add Student" size="sm">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sarah Ahmed" required />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" required />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Temporary password" required />
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
