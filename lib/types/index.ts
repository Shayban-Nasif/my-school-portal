export type UserRole = "teacher" | "student";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  classIds: string[];
  createdAt: Date;
  avatarUrl?: string;
}

export interface Class {
  id: string;
  name: string;
  teacherId: string;
  studentIds: string[];
  description: string;
  academicYear: string;
  createdAt: Date;
}

export type MaterialType = "book" | "material" | "activity";

export interface Material {
  id: string;
  classId: string;
  title: string;
  type: MaterialType;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  description: string;
  uploadedBy: string;
  uploadedAt: Date;
  visibleTo: "all" | string[];
}

export type SubmissionType = "upload" | "online" | "both";
export type SubmissionStatus = "pending" | "submitted" | "graded";

export interface Assignment {
  id: string;
  classId: string;
  title: string;
  description: string;
  assignedTo: string[];
  dueDate: Date;
  submissionType: SubmissionType;
  attachments: { name: string; url: string }[];
  maxScore: number;
  createdAt: Date;
  createdBy: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submittedAt: Date | null;
  textContent: string;
  fileUrl: string;
  fileName: string;
  score: number | null;
  feedback: string;
  gradedAt: Date | null;
  status: SubmissionStatus;
}

export type QuestionType = "mcq" | "true_false" | "short_answer" | "file_upload";
export type ExamStatus = "draft" | "published" | "closed";

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: string[];
  correctAnswer?: string;
  points: number;
}

export interface Exam {
  id: string;
  classId: string;
  title: string;
  description: string;
  assignedTo: string[];
  questions: Question[];
  startDate: Date;
  endDate: Date;
  durationMinutes: number;
  maxScore: number;
  status: ExamStatus;
  createdAt: Date;
  createdBy: string;
}

export interface ExamAnswer {
  questionId: string;
  value: string;
  fileUrl?: string;
}

export type ExamSubmissionStatus = "in_progress" | "submitted" | "graded";

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  answers: ExamAnswer[];
  submittedAt: Date | null;
  score: number | null;
  gradedAt: Date | null;
  startedAt: Date;
  status: ExamSubmissionStatus;
}

export type MilestoneStatus = "upcoming" | "in_progress" | "achieved";

export interface Milestone {
  id: string;
  classId: string;
  studentId: string;
  title: string;
  description: string;
  targetDate: Date;
  category: string;
  status: MilestoneStatus;
  createdAt: Date;
}

export type EventType = "exam" | "deadline" | "holiday" | "class" | "other";

export interface CalendarEvent {
  id: string;
  classId: string;
  title: string;
  date: Date;
  type: EventType;
  notes: string;
  createdBy: string;
}

export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface RoutineSlot {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subject: string;
  focus: string;
}

export interface Routine {
  id: string;
  classId: string;
  studentId: string;
  slots: RoutineSlot[];
  updatedAt: Date;
  updatedBy: string;
}

export interface StudentProgress {
  studentId: string;
  studentName: string;
  totalAssignments: number;
  submittedAssignments: number;
  gradedAssignments: number;
  averageAssignmentScore: number;
  totalExams: number;
  completedExams: number;
  averageExamScore: number;
  milestonesTotal: number;
  milestonesAchieved: number;
  overallProgress: number;
}
