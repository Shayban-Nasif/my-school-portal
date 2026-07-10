"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { getRoutine } from "@/lib/firebase/firestore";
import { Routine, RoutineSlot, DayOfWeek } from "@/lib/types";
import { DAY_ORDER, DAY_LABELS, LIFESTYLE_BLOCKS, formatTime12h } from "@/lib/utils/routine-template";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, Clock, Sparkles } from "lucide-react";

const JS_DAY_TO_KEY: DayOfWeek[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

type SlotStatus = "now" | "done" | "upcoming" | "other";

export default function StudentRoutinePage() {
  const { appUser } = useAuth();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    if (!appUser) return;
    getRoutine(appUser.uid).then((data) => {
      setRoutine(data);
      setLoading(false);
    });
  }, [appUser]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const today = JS_DAY_TO_KEY[now.getDay()];
  const currentTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Dates for the current Mon–Sun week, keyed by day name, for real calendar context.
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const weekDates: Record<string, Date> = {};
  DAY_ORDER.forEach((day, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekDates[day] = d;
  });

  function slotStatus(slot: RoutineSlot): SlotStatus {
    if (slot.day !== today) return "other";
    if (currentTime >= slot.endTime) return "done";
    if (currentTime >= slot.startTime) return "now";
    return "upcoming";
  }

  const allSlots = routine?.slots ?? [];
  const activeSlot = allSlots.find((s) => slotStatus(s) === "now");
  const upNext = allSlots
    .filter((s) => slotStatus(s) === "upcoming")
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];

  // Routine slots always win; lifestyle blocks fill the rest of the day.
  const activeLifestyle = !activeSlot
    ? LIFESTYLE_BLOCKS.find((b) => currentTime >= b.startTime && currentTime < b.endTime)
    : undefined;

  const bannerItem = activeSlot
    ? { label: activeSlot.subject, sub: activeSlot.focus, emoji: "", start: activeSlot.startTime, end: activeSlot.endTime, live: true }
    : activeLifestyle
    ? { label: activeLifestyle.label, sub: "", emoji: activeLifestyle.emoji, start: activeLifestyle.startTime, end: activeLifestyle.endTime, live: false }
    : null;

  const byDay: Record<string, RoutineSlot[]> = {};
  for (const day of DAY_ORDER) byDay[day] = [];
  for (const slot of allSlots) (byDay[slot.day] ??= []).push(slot);
  for (const day of DAY_ORDER) byDay[day].sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayIdx = DAY_ORDER.indexOf(today);
  const rotatedDays = [...DAY_ORDER.slice(todayIdx), ...DAY_ORDER.slice(0, todayIdx)];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Weekly Routine</h1>
        <p className="text-gray-500 text-sm mt-1">Your class timetable and curriculum focus for the week</p>
      </div>

      {/* Live date/time banner */}
      <Card className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-purple-100" />
            <div>
              <p className="text-2xl font-bold tabular-nums">
                {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </p>
              <p className="text-purple-100 text-sm">
                {now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
              </p>
            </div>
          </div>

          {bannerItem ? (
            <div className="flex-1 min-w-[220px] bg-white/15 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-100 uppercase tracking-wide">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
                </span>
                {bannerItem.live ? "Happening now" : "Right now"}
              </div>
              <p className="font-bold text-lg mt-0.5">
                {bannerItem.emoji && <span className="mr-1">{bannerItem.emoji}</span>}
                {bannerItem.label}
              </p>
              <p className="text-sm text-purple-100">
                {formatTime12h(bannerItem.start)} – {formatTime12h(bannerItem.end)}
              </p>
              {bannerItem.sub && <p className="text-xs text-purple-100 mt-1">{bannerItem.sub}</p>}
              <div className="w-full h-1.5 bg-white/20 rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, ((nowMinutes - toMinutes(bannerItem.start)) / (toMinutes(bannerItem.end) - toMinutes(bannerItem.start))) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ) : upNext ? (
            <div className="flex-1 min-w-[220px] bg-white/15 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-100 uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />Up next today
              </div>
              <p className="font-bold text-lg mt-0.5">{upNext.subject}</p>
              <p className="text-sm text-purple-100">
                starts {formatTime12h(upNext.startTime)} · in {Math.max(0, toMinutes(upNext.startTime) - nowMinutes)} min
              </p>
            </div>
          ) : (
            <div className="flex-1 min-w-[220px] bg-white/15 rounded-xl px-4 py-3">
              <p className="text-sm text-purple-100">No more sessions today — enjoy your free time!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" /></div>
      ) : !routine || routine.slots.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <CalendarClock className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500">No routine set yet</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rotatedDays.map((day) => {
            const isToday = day === today;
            return (
              <Card key={day} className={isToday ? "ring-2 ring-purple-500" : ""}>
                <CardHeader className="flex items-center justify-between">
                  <div>
                    <CardTitle>{DAY_LABELS[day]}</CardTitle>
                    <p className="text-xs text-gray-400">
                      {weekDates[day].toLocaleDateString([], { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  {isToday && <Badge variant="info">Today</Badge>}
                </CardHeader>
                <CardContent className="p-0">
                  {byDay[day].length === 0 ? (
                    <p className="text-sm text-gray-400 px-6 py-4">No sessions</p>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {byDay[day].map((slot) => {
                        const status = slotStatus(slot);
                        return (
                          <li
                            key={slot.id}
                            className={
                              status === "now"
                                ? "px-5 py-3 border-l-4 border-purple-500 bg-purple-50"
                                : status === "done"
                                ? "px-6 py-3 opacity-50"
                                : "px-6 py-3"
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className={`font-medium ${status === "done" ? "text-gray-500 line-through" : "text-gray-900"}`}>
                                {slot.subject}
                              </p>
                              <div className="flex items-center gap-2">
                                {status === "now" && <Badge variant="success">NOW</Badge>}
                                <p className="text-xs text-gray-500 whitespace-nowrap">
                                  {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                </p>
                              </div>
                            </div>
                            {slot.focus && <p className="text-xs text-gray-500 mt-1">{slot.focus}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
