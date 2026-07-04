"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import {
  getStudentAssignments,
  getStudentSubmission,
  getStudentExams,
  getEvents,
  getMilestones,
} from "@/lib/firebase/firestore";
import { Assignment, CalendarEvent, Milestone } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatDate, toDate } from "@/lib/utils";
import {
  ClipboardList,
  FileQuestion,
  Flag,
  CalendarDays,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function StudentDashboard() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [examCount, setExamCount] = useState(0);

  useEffect(() => {
    if (!appUser) return;
    getStudentAssignments(appUser.uid).then(async (asgns) => {
      setAssignments(asgns);
      let count = 0;
      for (const a of asgns) {
        const sub = await getStudentSubmission(a.id, appUser.uid);
        if (sub && (sub.status === "submitted" || sub.status === "graded")) count++;
      }
      setSubmittedCount(count);
    });
    getStudentExams(appUser.uid).then((exams) => setExamCount(exams.length));
  }, [appUser]);

  useEffect(() => {
    if (!appUser || !classes.length) return;
    const classId = classes[0].id;
    const now = new Date();
    getEvents(classId).then((events) => {
      setUpcomingEvents(
        events
          .filter((e) => {
            const d = toDate(e.date as unknown as Date);
            return d && d >= now;
          })
          .slice(0, 4)
      );
    });
    getMilestones(classId, appUser.uid).then(setMilestones);
  }, [appUser, classes]);

  const pendingAssignments = assignments.filter((a) => {
    const due = toDate(a.dueDate as unknown as Date);
    return due && due >= new Date();
  });

  const achieved = milestones.filter((m) => m.status === "achieved").length;
  const progressPct =
    assignments.length > 0 ? Math.round((submittedCount / assignments.length) * 100) : 0;

  const eventTypeColor: Record<string, string> = {
    exam: "danger",
    deadline: "warning",
    class: "info",
    holiday: "success",
    other: "default",
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hello, {appUser?.displayName?.split(" ")[0]} 🌟
        </h1>
        <p className="text-gray-500 text-sm mt-1">Keep up the great work!</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<ClipboardList className="w-5 h-5 text-indigo-600" />}
          bg="bg-indigo-50"
          label="Assignments"
          value={assignments.length}
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5 text-green-600" />}
          bg="bg-green-50"
          label="Submitted"
          value={submittedCount}
        />
        <StatCard
          icon={<FileQuestion className="w-5 h-5 text-purple-600" />}
          bg="bg-purple-50"
          label="Exams"
          value={examCount}
        />
        <StatCard
          icon={<Flag className="w-5 h-5 text-orange-600" />}
          bg="bg-orange-50"
          label="Milestones"
          value={`${achieved}/${milestones.length}`}
        />
      </div>

      {/* Overall progress */}
      <Card>
        <CardHeader>
          <CardTitle>Overall Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <ProgressBar value={progressPct} label="Assignments Completed" />
          {milestones.length > 0 && (
            <ProgressBar
              value={achieved}
              max={milestones.length}
              label="Milestones Achieved"
              className="mt-4"
            />
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending assignments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Assignments</CardTitle>
              {pendingAssignments.length > 0 && (
                <Badge variant="warning">{pendingAssignments.length} due</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {pendingAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                <CheckCircle2 className="w-10 h-10 mb-2" />
                <p className="text-sm">No upcoming assignments!</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {pendingAssignments.slice(0, 5).map((a) => (
                  <li key={a.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{a.title}</p>
                      <p className="text-xs text-gray-500">Due {formatDate(a.dueDate as unknown as Date)}</p>
                    </div>
                    <Badge variant="warning">
                      <Clock className="w-3 h-3 mr-1" />
                      Pending
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Upcoming events */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {upcomingEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                <CalendarDays className="w-10 h-10 mb-2" />
                <p className="text-sm">No upcoming events</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {upcomingEvents.map((event) => (
                  <li key={event.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{event.title}</p>
                      <p className="text-xs text-gray-500">{formatDate(event.date as unknown as Date)}</p>
                    </div>
                    <Badge variant={eventTypeColor[event.type] as "default"}>
                      {event.type}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Milestones */}
      {milestones.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Milestones</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-gray-100">
              {milestones.map((m) => (
                <li key={m.id} className="px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        m.status === "achieved"
                          ? "bg-green-500"
                          : m.status === "in_progress"
                          ? "bg-yellow-400"
                          : "bg-gray-300"
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{m.title}</p>
                      <p className="text-xs text-gray-500">{m.category} · Due {formatDate(m.targetDate as unknown as Date)}</p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      m.status === "achieved"
                        ? "success"
                        : m.status === "in_progress"
                        ? "warning"
                        : "outline"
                    }
                  >
                    {m.status.replace("_", " ")}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: number | string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-5">
        <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
