"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getEvents } from "@/lib/firebase/firestore";
import { CalendarEvent } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, toDate } from "@/lib/utils";
import { Calendar } from "lucide-react";

const typeBadge: Record<string, string> = { exam: "danger", deadline: "warning", class: "info", holiday: "success", other: "default" };
const typeEmoji: Record<string, string> = { exam: "📋", deadline: "⏰", class: "📚", holiday: "🎉", other: "📅" };

export default function StudentEventsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classes.length) return;
    getEvents(classes[0].id).then((data) => { setEvents(data); setLoading(false); });
  }, [classes]);

  const now = new Date();
  const upcoming = events.filter((e) => { const d = toDate(e.date as unknown as Date); return d && d >= now; });
  const past = events.filter((e) => { const d = toDate(e.date as unknown as Date); return d && d < now; });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
        <p className="text-gray-500 text-sm mt-1">Upcoming classes, exams, and important dates</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" /></div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Upcoming</CardTitle></CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-gray-100">
                  {upcoming.map((ev) => (
                    <li key={ev.id} className="px-6 py-4 flex items-center gap-4">
                      <div className="text-2xl">{typeEmoji[ev.type]}</div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{ev.title}</p>
                        <p className="text-sm text-gray-500">{formatDate(ev.date as unknown as Date)}</p>
                        {ev.notes && <p className="text-xs text-gray-400 mt-0.5">{ev.notes}</p>}
                      </div>
                      <Badge variant={typeBadge[ev.type] as "default"}>{ev.type}</Badge>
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
                  {past.slice(-8).reverse().map((ev) => (
                    <li key={ev.id} className="px-6 py-3 flex items-center gap-4 opacity-60">
                      <div className="text-xl">{typeEmoji[ev.type]}</div>
                      <div>
                        <p className="font-medium text-gray-700">{ev.title}</p>
                        <p className="text-sm text-gray-500">{formatDate(ev.date as unknown as Date)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {events.length === 0 && (
            <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
              <Calendar className="w-12 h-12 text-gray-300" />
              <p className="text-gray-500">No events scheduled yet</p>
            </CardContent></Card>
          )}
        </>
      )}
    </div>
  );
}
