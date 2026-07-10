import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./config";
import {
  Material,
  Assignment,
  Submission,
  Exam,
  ExamSubmission,
  Milestone,
  CalendarEvent,
  AppUser,
  Class,
  Routine,
  RoutineSlot,
} from "../types";

// ── Users ──────────────────────────────────────────────────────────
export async function getAllStudents(): Promise<AppUser[]> {
  const q = query(collection(db, "users"), where("role", "==", "student"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), uid: d.id } as AppUser));
}

export async function getUserById(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? ({ ...snap.data(), uid: snap.id } as AppUser) : null;
}

// ── Classes ────────────────────────────────────────────────────────
export async function getClasses(): Promise<Class[]> {
  const snap = await getDocs(collection(db, "classes"));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as Class));
}

export async function createClass(data: Omit<Class, "id" | "createdAt">): Promise<string> {
  const ref = await addDoc(collection(db, "classes"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function addStudentToClass(classId: string, studentId: string) {
  const ref = doc(db, "classes", classId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const current: string[] = snap.data().studentIds || [];
  if (!current.includes(studentId)) {
    await updateDoc(ref, { studentIds: [...current, studentId] });
  }
}

// ── Materials ──────────────────────────────────────────────────────
export async function getMaterials(classId: string): Promise<Material[]> {
  const q = query(collection(db, "materials"), where("classId", "==", classId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as Material))
    .sort((a, b) => {
      const ta = (a.uploadedAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const tb = (b.uploadedAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      return tb - ta;
    });
}

export async function addMaterial(data: Omit<Material, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "materials"), {
    ...data,
    uploadedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteMaterial(id: string) {
  await deleteDoc(doc(db, "materials", id));
}

// ── Assignments ────────────────────────────────────────────────────
export async function getAssignments(classId: string): Promise<Assignment[]> {
  const q = query(collection(db, "assignments"), where("classId", "==", classId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as Assignment))
    .sort((a, b) => {
      const ta = (a.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const tb = (b.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      return tb - ta;
    });
}

export async function getStudentAssignments(studentId: string): Promise<Assignment[]> {
  const q = query(
    collection(db, "assignments"),
    where("assignedTo", "array-contains", studentId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as Assignment));
}

export async function createAssignment(data: Omit<Assignment, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "assignments"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getSubmissions(assignmentId: string): Promise<Submission[]> {
  const q = query(
    collection(db, "submissions"),
    where("assignmentId", "==", assignmentId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as Submission));
}

export async function getStudentSubmission(
  assignmentId: string,
  studentId: string
): Promise<Submission | null> {
  const q = query(
    collection(db, "submissions"),
    where("assignmentId", "==", assignmentId),
    where("studentId", "==", studentId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { ...snap.docs[0].data(), id: snap.docs[0].id } as Submission;
}

export async function upsertSubmission(data: Omit<Submission, "id">, existingId?: string) {
  if (existingId) {
    await updateDoc(doc(db, "submissions", existingId), {
      ...data,
      submittedAt: serverTimestamp(),
      status: "submitted",
    });
    return existingId;
  }
  const ref = await addDoc(collection(db, "submissions"), {
    ...data,
    submittedAt: serverTimestamp(),
    status: "submitted",
  });
  return ref.id;
}

export async function gradeSubmission(
  id: string,
  score: number,
  feedback: string
) {
  await updateDoc(doc(db, "submissions", id), {
    score,
    feedback,
    gradedAt: serverTimestamp(),
    status: "graded",
  });
}

// ── Exams ──────────────────────────────────────────────────────────
export async function getExams(classId: string): Promise<Exam[]> {
  const q = query(collection(db, "exams"), where("classId", "==", classId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as Exam))
    .sort((a, b) => {
      const ta = (a.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const tb = (b.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ?? 0;
      return tb - ta;
    });
}

export async function getAssignmentById(id: string): Promise<Assignment | null> {
  const snap = await getDoc(doc(db, "assignments", id));
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as Assignment) : null;
}

export async function getExamById(id: string): Promise<Exam | null> {
  const snap = await getDoc(doc(db, "exams", id));
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as Exam) : null;
}

export async function getStudentExams(studentId: string): Promise<Exam[]> {
  const q = query(
    collection(db, "exams"),
    where("assignedTo", "array-contains", studentId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as Exam))
    .filter((e) => e.status === "published");
}

export async function createExam(data: Omit<Exam, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "exams"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateExamStatus(id: string, status: Exam["status"]) {
  await updateDoc(doc(db, "exams", id), { status });
}

export async function getExamSubmissions(examId: string): Promise<ExamSubmission[]> {
  const q = query(
    collection(db, "examSubmissions"),
    where("examId", "==", examId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as ExamSubmission));
}

export async function getStudentExamSubmission(
  examId: string,
  studentId: string
): Promise<ExamSubmission | null> {
  const q = query(
    collection(db, "examSubmissions"),
    where("examId", "==", examId),
    where("studentId", "==", studentId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { ...snap.docs[0].data(), id: snap.docs[0].id } as ExamSubmission;
}

export async function startExamSubmission(
  examId: string,
  studentId: string,
  studentName: string
): Promise<string> {
  const ref = await addDoc(collection(db, "examSubmissions"), {
    examId,
    studentId,
    studentName,
    answers: [],
    startedAt: serverTimestamp(),
    submittedAt: null,
    score: null,
    gradedAt: null,
    status: "in_progress",
  });
  return ref.id;
}

export async function submitExam(id: string, answers: ExamSubmission["answers"]) {
  await updateDoc(doc(db, "examSubmissions", id), {
    answers,
    submittedAt: serverTimestamp(),
    status: "submitted",
  });
}

export async function gradeExamSubmission(
  id: string,
  score: number
) {
  await updateDoc(doc(db, "examSubmissions", id), {
    score,
    gradedAt: serverTimestamp(),
    status: "graded",
  });
}

// ── Milestones ─────────────────────────────────────────────────────
export async function getMilestones(
  classId: string,
  studentId?: string
): Promise<Milestone[]> {
  const constraints = [where("classId", "==", classId)];
  if (studentId) constraints.push(where("studentId", "==", studentId));
  const q = query(collection(db, "milestones"), ...constraints);
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as Milestone))
    .sort((a, b) => {
      const ta = (a.targetDate as unknown as { toMillis?: () => number })?.toMillis?.() ?? new Date(a.targetDate as unknown as string).getTime();
      const tb = (b.targetDate as unknown as { toMillis?: () => number })?.toMillis?.() ?? new Date(b.targetDate as unknown as string).getTime();
      return ta - tb;
    });
}

export async function createMilestone(data: Omit<Milestone, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "milestones"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateMilestoneStatus(id: string, status: Milestone["status"]) {
  await updateDoc(doc(db, "milestones", id), { status });
}

// ── Events ─────────────────────────────────────────────────────────
export async function getEvents(classId: string): Promise<CalendarEvent[]> {
  const q = query(collection(db, "events"), where("classId", "==", classId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as CalendarEvent))
    .sort((a, b) => {
      const ta = (a.date as unknown as { toMillis?: () => number })?.toMillis?.() ?? new Date(a.date as unknown as string).getTime();
      const tb = (b.date as unknown as { toMillis?: () => number })?.toMillis?.() ?? new Date(b.date as unknown as string).getTime();
      return ta - tb;
    });
}

export async function createEvent(data: Omit<CalendarEvent, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "events"), data);
  return ref.id;
}

export async function deleteEvent(id: string) {
  await deleteDoc(doc(db, "events", id));
}

// ── Routines ───────────────────────────────────────────────────────
export async function getRoutine(studentId: string): Promise<Routine | null> {
  const q = query(collection(db, "routines"), where("studentId", "==", studentId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { ...snap.docs[0].data(), id: snap.docs[0].id } as Routine;
}

export async function saveRoutine(
  classId: string,
  studentId: string,
  slots: RoutineSlot[],
  updatedBy: string,
  existingId?: string
): Promise<string> {
  if (existingId) {
    await updateDoc(doc(db, "routines", existingId), {
      slots,
      updatedAt: serverTimestamp(),
      updatedBy,
    });
    return existingId;
  }
  const ref = await addDoc(collection(db, "routines"), {
    classId,
    studentId,
    slots,
    updatedAt: serverTimestamp(),
    updatedBy,
  });
  return ref.id;
}
