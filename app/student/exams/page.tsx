"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { getStudentExams, getStudentExamSubmission } from "@/lib/firebase/firestore";
import { Exam, ExamSubmission } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, toDate } from "@/lib/utils";
import { FileQuestion, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";

interface ExamWithSub { exam: Exam; sub: ExamSubmission | null; }

export default function StudentExamsPage() {
  const { appUser } = useAuth();
  const [items, setItems] = useState<ExamWithSub[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!appUser) return;
    getStudentExams(appUser.uid).then(async (exams) => {
      const result: ExamWithSub[] = [];
      for (const exam of exams) {
        const sub = await getStudentExamSubmission(exam.id, appUser.uid);
        result.push({ exam, sub });
      }
      setItems(result);
      setLoading(false);
    });
  }, [appUser]);

  function statusBadge(exam: Exam, sub: ExamSubmission | null) {
    if (sub?.status === "graded") return <Badge variant="success">Graded</Badge>;
    if (sub?.status === "submitted") return <Badge variant="info">Submitted</Badge>;
    if (sub?.status === "in_progress") return <Badge variant="warning">In Progress</Badge>;
    const now = new Date();
    const start = toDate(exam.startDate as unknown as Date);
    const end = toDate(exam.endDate as unknown as Date);
    if (end && now > end) return <Badge variant="default">Closed</Badge>;
    if (start && now < start) return <Badge variant="outline">Upcoming</Badge>;
    return <Badge variant="info">Available</Badge>;
  }

  function canTake(exam: Exam, sub: ExamSubmission | null) {
    if (sub && sub.status !== "in_progress") return false;
    const now = new Date();
    const start = toDate(exam.startDate as unknown as Date);
    const end = toDate(exam.endDate as unknown as Date);
    return (!start || now >= start) && (!end || now <= end);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Exams</h1>
        <p className="text-gray-500 text-sm mt-1">Your assigned exams</p>
      </div>
      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" /></div>
      ) : items.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 gap-3">
          <FileQuestion className="w-12 h-12 text-gray-300" />
          <p className="text-gray-500 font-medium">No exams assigned yet</p>
        </CardContent></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map(({ exam, sub }) => (
            <Link key={exam.id} href={`/student/exams/${exam.id}`} className="block">
              <Card className="hover:shadow-md hover:border-purple-200 transition-all cursor-pointer">
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FileQuestion className="w-5 h-5 text-purple-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{exam.title}</h3>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        {statusBadge(exam, sub)}
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />{exam.durationMinutes} min
                        </span>
                        <span className="text-xs text-gray-400">{exam.questions.length} questions</span>
                        {sub?.status === "graded" && (
                          <Badge variant="success">{sub.score}/{exam.maxScore} pts</Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(exam.startDate as unknown as Date)} – {formatDate(exam.endDate as unknown as Date)}
                      </p>
                    </div>
                  </div>
                  {canTake(exam, sub) ? (
                    <Button className="bg-purple-600 hover:bg-purple-700 pointer-events-none">
                      {sub?.status === "in_progress" ? "Continue" : "Start Exam"}
                    </Button>
                  ) : (
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
