"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getMaterials, addMaterial, deleteMaterial } from "@/lib/firebase/firestore";
import { uploadFile, deleteFile, materialPath } from "@/lib/firebase/storage";
import { Material, MaterialType } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatDate, formatBytes } from "@/lib/utils";
import {
  Upload,
  Trash2,
  Download,
  BookOpen,
  FileText,
  Clipboard,
  Plus,
} from "lucide-react";

const typeOptions = [
  { value: "book", label: "Book" },
  { value: "material", label: "Study Material" },
  { value: "activity", label: "Activity / Worksheet" },
];

const typeIcons: Record<MaterialType, React.ReactNode> = {
  book: <BookOpen className="w-5 h-5 text-indigo-500" />,
  material: <FileText className="w-5 h-5 text-blue-500" />,
  activity: <Clipboard className="w-5 h-5 text-purple-500" />,
};

const typeBadge: Record<MaterialType, string> = {
  book: "info",
  material: "default",
  activity: "warning",
};

export default function TeacherMaterialsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<MaterialType>("book");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const classId = classes[0]?.id;

  useEffect(() => {
    if (!classId) return;
    getMaterials(classId).then((data) => {
      setMaterials(data);
      setLoading(false);
    });
  }, [classId]);

  function resetForm() {
    setTitle("");
    setType("book");
    setDescription("");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
    setUploadProgress(0);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !classId || !appUser) return;
    setUploading(true);
    try {
      const path = materialPath(classId, file.name);
      const url = await uploadFile(path, file, setUploadProgress);
      const id = await addMaterial({
        classId,
        title,
        type,
        description,
        fileUrl: url,
        fileName: file.name,
        fileSize: file.size,
        uploadedBy: appUser.uid,
        uploadedAt: new Date(),
        visibleTo: "all",
      });
      const newMaterial: Material = {
        id,
        classId,
        title,
        type,
        description,
        fileUrl: url,
        fileName: file.name,
        fileSize: file.size,
        uploadedBy: appUser.uid,
        uploadedAt: new Date(),
        visibleTo: "all",
      };
      setMaterials((prev) => [newMaterial, ...prev]);
      resetForm();
      setShowModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(material: Material) {
    if (!confirm(`Delete "${material.title}"?`)) return;
    try {
      const path = materialPath(material.classId, material.fileName);
      await deleteFile(path).catch(() => {});
      await deleteMaterial(material.id);
      setMaterials((prev) => prev.filter((m) => m.id !== material.id));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Materials</h1>
          <p className="text-gray-500 text-sm mt-1">Books, study materials, and activity sheets</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" />
          Upload Material
        </Button>
      </div>

      {/* Material grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : materials.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <Upload className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500 font-medium">No materials uploaded yet</p>
            <Button onClick={() => setShowModal(true)} size="sm">
              Upload your first material
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {materials.map((m) => (
            <Card key={m.id} className="flex flex-col">
              <CardContent className="flex-1 py-5">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    {typeIcons[m.type]}
                    <Badge variant={typeBadge[m.type] as "default"}>{m.type}</Badge>
                  </div>
                  <button
                    onClick={() => handleDelete(m)}
                    className="text-gray-400 hover:text-red-500 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="font-semibold text-gray-900 text-sm mb-1">{m.title}</h3>
                {m.description && (
                  <p className="text-xs text-gray-500 mb-2 line-clamp-2">{m.description}</p>
                )}
                <div className="text-xs text-gray-400 mt-auto">
                  <p>{m.fileName}</p>
                  <p>{formatBytes(m.fileSize)} · {formatDate(m.uploadedAt)}</p>
                </div>
              </CardContent>
              <div className="px-5 pb-4">
                <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                  <Button variant="outline" size="sm" className="w-full">
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </Button>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="Upload Material" size="md">
        <form onSubmit={handleUpload} className="flex flex-col gap-4">
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. English Alphabet Book"
            required
          />
          <Select
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as MaterialType)}
            options={typeOptions}
          />
          <Textarea
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this material"
            rows={3}
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">File</label>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.mp4,.mp3"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
              className="text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
            />
          </div>
          {uploading && (
            <div className="flex flex-col gap-1">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-indigo-500 h-2 rounded-full transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 text-right">{uploadProgress}%</p>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" loading={uploading} disabled={!file} className="flex-1">
              <Upload className="w-4 h-4" />
              Upload
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
