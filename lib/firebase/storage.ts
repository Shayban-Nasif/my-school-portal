import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./config";

export type UploadProgressCallback = (progress: number) => void;

export async function uploadFile(
  path: string,
  file: File,
  onProgress?: UploadProgressCallback
): Promise<string> {
  const storageRef = ref(storage, path);
  const task = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        const pct = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress?.(Math.round(pct));
      },
      reject,
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}

export async function deleteFile(path: string) {
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
}

export function materialPath(classId: string, fileName: string) {
  return `materials/${classId}/${Date.now()}_${fileName}`;
}

export function submissionPath(assignmentId: string, studentId: string, fileName: string) {
  return `submissions/${assignmentId}/${studentId}/${Date.now()}_${fileName}`;
}

export function examAnswerPath(examId: string, studentId: string, questionId: string, fileName: string) {
  return `exam-answers/${examId}/${studentId}/${questionId}_${fileName}`;
}
