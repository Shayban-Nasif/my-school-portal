"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { getStudentAssignments, getStudentSubmission } from "@/lib/firebase/firestore";
import { Assignment, Submission } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { ClipboardList, ChevronRight, CheckCircle, Clock } from "lucide-react";
import Link from "next/link";

interface AssignmentWithSub {
  assignment: Assignment;
  submission: Submission | null;
}

export default function StudentAssignmentsPage() {
  const { appUser } = useAuth();
  const [items, setItems] = useState<AssignmentWithSub[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!appUser) return;
    getStudentAssignments(appUser.uid).then(async (asgns) => {
      const withSubs: AssignmentWithSub[] = [];
      for (const a of asgns) {
        const sub = await getStudentSubmission(a.id, appUser.uid);
        withSubs.push({ assignment: a, submission: sub });
      }
      setItems(withSubs);
      setLoading(false);
    });
  }, [appUser]);

  const statusBadge = (sub: Submission | null) => {
    if (!sub) return <Badge variant="outline">Not Started</Badge>;
    if (sub.status === "graded") return <Badge variant="success">Graded</Badge>;
    return <Badge variant="info">Submitted</Badge>;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <p className="text-gray-500 text-sm mt-1">Your assigned work from the teacher</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <ClipboardList className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500 font-medium">No assignments yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map(({ assignment: a, submission: sub }) => {
            const due = new Date(a.dueDate as unknown as string);
            const overdue = due < new Date() && !sub;
            return (
              <Link key={a.id} href={`/student/assignments/${a.id}`} className="block">
                <Card className="hover:shadow-md hover:border-purple-200 transition-all cursor-pointer">
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        sub?.status === "graded" ? "bg-green-50" : overdue ? "bg-red-50" : "bg-purple-50"
                      }`}>
                        {sub?.status === "graded" ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <Clock className={`w-5 h-5 ${overdue ? "text-red-400" : "text-purple-400"}`} />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{a.title}</h3>
                        <p className="text-sm text-gray-500 line-clamp-1">{a.description}</p>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                          <span className={`text-xs ${overdue ? "text-red-500 font-medium" : "text-gray-400"}`}>
                            Due {formatDate(a.dueDate as unknown as Date)}
                          </span>
                          {statusBadge(sub)}
                          {sub?.status === "graded" && sub.score !== null && (
                            <Badge variant="success">{sub.score}/{a.maxScore} pts</Badge>
                          )}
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
    </div>
  );
}
