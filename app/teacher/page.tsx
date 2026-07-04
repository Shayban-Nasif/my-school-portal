"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import {
  getAssignments,
  getSubmissions,
  getExams,
  getEvents,
  getAllStudents,
} from "@/lib/firebase/firestore";
import { Assignment, Submission, CalendarEvent, AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatRelative } from "@/lib/utils";
import {
  Users,
  ClipboardList,
  FileQuestion,
  CheckCircle,
  Clock,
  CalendarDays,
} from "lucide-react";

interface PendingGrade {
  assignment: Assignment;
  submission: Submission;
}

export default function TeacherDashboard() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [students, setStudents] = useState<AppUser[]>([]);
  const [pendingGrades, setPendingGrades] = useState<PendingGrade[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([]);
  const [totalAssignments, setTotalAssignments] = useState(0);
  const [totalExams, setTotalExams] = useState(0);

  useEffect(() => {
    getAllStudents().then(setStudents);
  }, []);

  useEffect(() => {
    if (!classes.length) return;
    const classId = classes[0].id;

    getAssignments(classId).then(async (assignments) => {
      setTotalAssignments(assignments.length);
      const pending: PendingGrade[] = [];
      for (const a of assignments) {
        const subs = await getSubmissions(a.id);
        subs.filter((s) => s.status === "submitted").forEach((s) => {
          pending.push({ assignment: a, submission: s });
        });
      }
      setPendingGrades(pending);
    });

    getExams(classId).then((exams) => setTotalExams(exams.length));

    getEvents(classId).then((events) => {
      const now = new Date();
      setUpcomingEvents(
        events
          .filter((e) => {
            const d = e.date instanceof Date ? e.date : (e.date as { toDate: () => Date }).toDate?.() ?? new Date(e.date as unknown as string);
            return d >= now;
          })
          .slice(0, 5)
      );
    });
  }, [classes]);

  const eventTypeColor: Record<string, string> = {
    exam: "danger",
    deadline: "warning",
    class: "info",
    holiday: "success",
    other: "default",
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good morning, {appUser?.displayName?.split(" ")[0]} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">Here's what's happening today</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-5 h-5 text-blue-600" />}
          bg="bg-blue-50"
          label="Students"
          value={students.length}
        />
        <StatCard
          icon={<ClipboardList className="w-5 h-5 text-indigo-600" />}
          bg="bg-indigo-50"
          label="Assignments"
          value={totalAssignments}
        />
        <StatCard
          icon={<FileQuestion className="w-5 h-5 text-purple-600" />}
          bg="bg-purple-50"
          label="Exams"
          value={totalExams}
        />
        <StatCard
          icon={<Clock className="w-5 h-5 text-orange-600" />}
          bg="bg-orange-50"
          label="Pending Grades"
          value={pendingGrades.length}
          highlight={pendingGrades.length > 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending grades */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pending Grades</CardTitle>
              {pendingGrades.length > 0 && (
                <Badge variant="warning">{pendingGrades.length} ungraded</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {pendingGrades.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                <CheckCircle className="w-10 h-10 mb-2" />
                <p className="text-sm">All caught up!</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {pendingGrades.slice(0, 5).map(({ assignment, submission }) => (
                  <li key={submission.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{assignment.title}</p>
                      <p className="text-xs text-gray-500">{submission.studentName}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="warning">Submitted</Badge>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatRelative(submission.submittedAt)}
                      </p>
                    </div>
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
                      <p className="text-xs text-gray-500">{formatDate(event.date)}</p>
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

      {/* Students overview */}
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <Users className="w-10 h-10 mb-2" />
              <p className="text-sm">No students yet. Add students from the Students section.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {students.map((s) => (
                <li key={s.uid} className="px-6 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-semibold text-sm">
                    {s.displayName?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{s.displayName}</p>
                    <p className="text-xs text-gray-500">{s.email}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon,
  bg,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-orange-300 ring-1 ring-orange-200" : ""}>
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
