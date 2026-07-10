"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getAllStudents, getRoutine, saveRoutine } from "@/lib/firebase/firestore";
import { AppUser, RoutineSlot, DayOfWeek } from "@/lib/types";
import { buildDefaultRoutineSlots, DAY_ORDER, DAY_LABELS } from "@/lib/utils/routine-template";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CalendarClock, Copy, Plus, Trash2, Users } from "lucide-react";

const dayOptions = DAY_ORDER.map((d) => ({ value: d, label: DAY_LABELS[d] }));

function withIds(slots: Omit<RoutineSlot, "id">[]): RoutineSlot[] {
  return slots.map((s, i) => ({ ...s, id: `${s.day}-${i}-${Date.now()}` }));
}

export default function TeacherRoutinePage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [students, setStudents] = useState<AppUser[]>([]);
  const [studentId, setStudentId] = useState("");
  const [routineId, setRoutineId] = useState<string | undefined>();
  const [slots, setSlots] = useState<RoutineSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copySourceDay, setCopySourceDay] = useState<DayOfWeek>("friday");

  const classId = classes[0]?.id;

  useEffect(() => {
    getAllStudents().then((data) => {
      setStudents(data);
      if (data.length > 0) setStudentId(data[0].uid);
    });
  }, []);

  useEffect(() => {
    if (!studentId) return;
    getRoutine(studentId).then((routine) => {
      if (routine) {
        setRoutineId(routine.id);
        setSlots(routine.slots);
      } else {
        setRoutineId(undefined);
        setSlots(withIds(buildDefaultRoutineSlots()));
      }
      setSaved(false);
      setLoading(false);
    });
  }, [studentId]);

  function updateSlot(id: string, patch: Partial<RoutineSlot>) {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addSlot() {
    setSlots((prev) => [
      ...prev,
      { id: `new-${Date.now()}`, day: "monday", startTime: "09:00", endTime: "09:25", subject: "", focus: "" },
    ]);
  }

  function removeSlot(id: string) {
    setSlots((prev) => prev.filter((s) => s.id !== id));
  }

  function copyDayToAllDays() {
    setSlots((prev) => {
      const template = prev.filter((s) => s.day === copySourceDay);
      if (template.length === 0) return prev;
      const kept = prev.filter((s) => s.day === copySourceDay);
      const others = DAY_ORDER.filter((d) => d !== copySourceDay);
      const copied = others.flatMap((d) =>
        template.map((t, i) => ({
          ...t,
          id: `${d}-copy-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          day: d,
        }))
      );
      return [...kept, ...copied];
    });
  }

  async function handleSave() {
    if (!classId || !studentId || !appUser) return;
    setSaving(true);
    try {
      const id = await saveRoutine(classId, studentId, slots, appUser.uid, routineId);
      setRoutineId(id);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  const sortedSlots = [...slots].sort((a, b) => {
    const dd = DAY_ORDER.indexOf(a.day as DayOfWeek) - DAY_ORDER.indexOf(b.day as DayOfWeek);
    return dd !== 0 ? dd : a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Weekly Routine</h1>
          <p className="text-gray-500 text-sm mt-1">Build a student&apos;s weekly timetable and curriculum focus</p>
        </div>
        <Button onClick={handleSave} loading={saving} disabled={!studentId}>Save Routine</Button>
      </div>

      {students.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <Users className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500">No students enrolled yet</p>
        </CardContent></Card>
      ) : (
        <>
          <Card>
            <CardContent className="py-4">
              <Select
                label="Student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                options={students.map((s) => ({ value: s.uid, label: s.displayName }))}
              />
            </CardContent>
          </Card>

          {loading ? (
            <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
          ) : (
            <Card>
              <CardHeader className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2"><CalendarClock className="w-4 h-4 text-indigo-600" />Slots</CardTitle>
                  <Button variant="outline" size="sm" onClick={addSlot}><Plus className="w-4 h-4" />Add Slot</Button>
                </div>
                <div className="flex items-end gap-2 bg-indigo-50 rounded-lg p-3">
                  <div className="flex-1">
                    <Select
                      label="Copy one day's slots to every other day"
                      value={copySourceDay}
                      onChange={(e) => setCopySourceDay(e.target.value as DayOfWeek)}
                      options={dayOptions}
                    />
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={copyDayToAllDays}>
                    <Copy className="w-4 h-4" />Copy to all days
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {sortedSlots.length === 0 && (
                  <p className="text-sm text-gray-500 py-4 text-center">No slots yet — add one to get started.</p>
                )}
                {sortedSlots.map((slot) => (
                  <div key={slot.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start border border-gray-100 rounded-lg p-3">
                    <div className="md:col-span-2">
                      <Select value={slot.day} onChange={(e) => updateSlot(slot.id, { day: e.target.value as DayOfWeek })} options={dayOptions} />
                    </div>
                    <div className="md:col-span-2">
                      <Input type="time" value={slot.startTime} onChange={(e) => updateSlot(slot.id, { startTime: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Input type="time" value={slot.endTime} onChange={(e) => updateSlot(slot.id, { endTime: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Input placeholder="Subject" value={slot.subject} onChange={(e) => updateSlot(slot.id, { subject: e.target.value })} />
                    </div>
                    <div className="md:col-span-3">
                      <Input placeholder="Curriculum focus" value={slot.focus} onChange={(e) => updateSlot(slot.id, { focus: e.target.value })} />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => removeSlot(slot.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {saved && <p className="text-sm text-green-600">Routine saved.</p>}
        </>
      )}
    </div>
  );
}
