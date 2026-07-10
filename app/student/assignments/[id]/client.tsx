"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, usePathname } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  getAssignmentById,
  getStudentSubmission,
  upsertSubmission,
} from "@/lib/firebase/firestore";
import { uploadFile, submissionPath } from "@/lib/firebase/storage";
import { Assignment, Submission } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { Download, Upload, CheckCircle, Star } from "lucide-react";

function useRealId() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  if (params?.id && params.id !== "_") return params.id;
  const segments = pathname.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "_";
}

export default function StudentAssignmentDetailPage() {
  const id = useRealId();
  const { appUser } = useAuth();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!appUser || !id || id === "_") return;
    setLoading(true);
    Promise.all([
      getAssignmentById(id),
      getStudentSubmission(id, appUser.uid),
    ]).then(([asgn, sub]) => {
      setAssignment(asgn);
      setSubmission(sub);
      if (sub?.textContent) setText(sub.textContent);
      setLoading(false);
    }).catch((err) => {
      console.error("Failed to load assignment:", err);
      setError("Failed to load assignment. Please try again.");
      setLoading(false);
    });
  }, [id, appUser]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!appUser || !assignment) return;
    setSubmitting(true);
    try {
      let fileUrl = submission?.fileUrl ?? "";
      let fileName = submission?.fileName ?? "";
      if (file) {
        const path = submissionPath(id, appUser.uid, file.name);
        fileUrl = await uploadFile(path, file, setUploadProgress);
        fileName = file.name;
      }
      const subId = await upsertSubmission(
        {
          assignmentId: id,
          studentId: appUser.uid,
          studentName: appUser.displayName,
          submittedAt: new Date(),
          textContent: text,
          fileUrl,
          fileName,
          score: null,
          feedback: "",
          gradedAt: null,
          status: "submitted",
        },
        submission?.id
      );
      setSubmission((prev) => ({
        ...(prev ?? {
          id: subId,
          assignmentId: id,
          studentId: appUser.uid,
          studentName: appUser.displayName,
          score: null,
          feedback: "",
          gradedAt: null,
        }),
        textContent: text,
        fileUrl,
        fileName,
        submittedAt: new Date(),
        status: "submitted",
      } as Submission));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error) return <p className="text-red-500">{error}</p>;

  if (!assignment) {
    return <p className="text-gray-500">Assignment not found.</p>;
  }

  const isGraded = submission?.status === "graded";

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{assignment.title}</h1>
        <p className="text-gray-500 text-sm mt-1">Due {formatDate(assignment.dueDate as unknown as Date)}</p>
      </div>

      {/* Assignment details */}
      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">
            {assignment.description || "No instructions provided."}
          </p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <Badge variant="outline">Max score: {assignment.maxScore} pts</Badge>
            <Badge variant="outline">Submission: {assignment.submissionType}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Grade display */}
      {isGraded && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Star className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-semibold text-green-800 text-lg">
                  {submission.score} / {assignment.maxScore}
                </p>
                {submission.feedback && (
                  <p className="text-sm text-green-700 mt-1">{submission.feedback}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submission form */}
      {!isGraded && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Your Submission</CardTitle>
              {submission?.status === "submitted" && (
                <Badge variant="info">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Submitted
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {(assignment.submissionType === "online" || assignment.submissionType === "both") && (
                <Textarea
                  label="Your Answer"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write your answer here…"
                  rows={6}
                />
              )}
              {(assignment.submissionType === "upload" || assignment.submissionType === "both") && (
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700">Upload File</label>
                  {submission?.fileUrl && (
                    <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="mb-2">
                      <Button type="button" variant="outline" size="sm">
                        <Download className="w-3.5 h-3.5" />
                        View Previous Submission
                      </Button>
                    </a>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-purple-50 file:text-purple-600 hover:file:bg-purple-100 cursor-pointer"
                  />
                </div>
              )}
              {submitting && uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
              <Button type="submit" loading={submitting} className="w-full bg-purple-600 hover:bg-purple-700">
                <Upload className="w-4 h-4" />
                {submission?.status === "submitted" ? "Resubmit" : "Submit Assignment"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
