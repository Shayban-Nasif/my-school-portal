"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { getRoutine } from "@/lib/firebase/firestore";
import { Routine, RoutineSlot, DayOfWeek } from "@/lib/types";
import { DAY_ORDER, DAY_LABELS, formatTime12h } from "@/lib/utils/routine-template";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarClock } from "lucide-react";

export default function StudentRoutinePage() {
  const { appUser } = useAuth();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!appUser) return;
    getRoutine(appUser.uid).then((data) => {
      setRoutine(data);
      setLoading(false);
    });
  }, [appUser]);

  const byDay: Record<string, RoutineSlot[]> = {};
  for (const day of DAY_ORDER) byDay[day] = [];
  for (const slot of routine?.slots ?? []) {
    (byDay[slot.day] ??= []).push(slot);
  }
  for (const day of DAY_ORDER) byDay[day].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Weekly Routine</h1>
        <p className="text-gray-500 text-sm mt-1">Your class timetable and curriculum focus for the week</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" /></div>
      ) : !routine || routine.slots.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <CalendarClock className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500">No routine set yet</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(DAY_ORDER as readonly DayOfWeek[]).map((day) => (
            <Card key={day}>
              <CardHeader><CardTitle>{DAY_LABELS[day]}</CardTitle></CardHeader>
              <CardContent className="p-0">
                {byDay[day].length === 0 ? (
                  <p className="text-sm text-gray-400 px-6 py-4">No sessions</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {byDay[day].map((slot) => (
                      <li key={slot.id} className="px-6 py-3">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-gray-900">{slot.subject}</p>
                          <p className="text-xs text-gray-500">{formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}</p>
                        </div>
                        {slot.focus && <p className="text-xs text-gray-500 mt-1">{slot.focus}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
