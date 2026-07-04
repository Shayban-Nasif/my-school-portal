"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getEvents, createEvent, deleteEvent } from "@/lib/firebase/firestore";
import { CalendarEvent, EventType } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate, toDate } from "@/lib/utils";
import { Calendar, Plus, Trash2 } from "lucide-react";

const typeOptions = [
  { value: "class", label: "Class" },
  { value: "exam", label: "Exam" },
  { value: "deadline", label: "Deadline" },
  { value: "holiday", label: "Holiday" },
  { value: "other", label: "Other" },
];

const typeBadge: Record<string, string> = { exam: "danger", deadline: "warning", class: "info", holiday: "success", other: "default" };

export default function TeacherEventsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState<EventType>("class");
  const [notes, setNotes] = useState("");

  const classId = classes[0]?.id;

  useEffect(() => {
    if (!classId) return;
    getEvents(classId).then((data) => { setEvents(data); setLoading(false); });
  }, [classId]);

  function resetForm() { setTitle(""); setDate(""); setType("class"); setNotes(""); }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!classId || !appUser) return;
    setSaving(true);
    try {
      const id = await createEvent({ classId, title, date: new Date(date), type, notes, createdBy: appUser.uid });
      setEvents((prev) => [...prev, { id, classId, title, date: new Date(date), type, notes, createdBy: appUser.uid }].sort((a, b) => {
        const da = toDate(a.date as unknown as Date)?.getTime() ?? 0;
        const db = toDate(b.date as unknown as Date)?.getTime() ?? 0;
        return da - db;
      }));
      resetForm(); setShowModal(false);
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this event?")) return;
    await deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  const now = new Date();
  const upcoming = events.filter((e) => { const d = toDate(e.date as unknown as Date); return d && d >= now; });
  const past = events.filter((e) => { const d = toDate(e.date as unknown as Date); return d && d < now; });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Events</h1>
          <p className="text-gray-500 text-sm mt-1">Schedule classes, exams, and important dates</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" />Add Event</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Upcoming</CardTitle></CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-gray-100">
                  {upcoming.map((ev) => (
                    <li key={ev.id} className="px-6 py-3 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{ev.title}</p>
                        <p className="text-sm text-gray-500">{formatDate(ev.date as unknown as Date)}</p>
                        {ev.notes && <p className="text-xs text-gray-400">{ev.notes}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={typeBadge[ev.type] as "default"}>{ev.type}</Badge>
                        <button onClick={() => handleDelete(ev.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {past.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-gray-500">Past Events</CardTitle></CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-gray-100">
                  {past.slice(-10).reverse().map((ev) => (
                    <li key={ev.id} className="px-6 py-3 flex items-center justify-between opacity-60">
                      <div>
                        <p className="font-medium text-gray-700">{ev.title}</p>
                        <p className="text-sm text-gray-500">{formatDate(ev.date as unknown as Date)}</p>
                      </div>
                      <Badge variant={typeBadge[ev.type] as "default"}>{ev.type}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {events.length === 0 && (
            <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
              <Calendar className="w-12 h-12 text-gray-300" />
              <p className="text-gray-500 font-medium">No events yet</p>
              <Button onClick={() => setShowModal(true)} size="sm">Add first event</Button>
            </CardContent></Card>
          )}
        </>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="Add Event" size="sm">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Mid-term Exam" required />
          <Input label="Date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required />
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as EventType)} options={typeOptions} />
          <Textarea label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Add Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
