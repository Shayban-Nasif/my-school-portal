"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useClasses } from "@/lib/hooks/useClass";
import { getMaterials } from "@/lib/firebase/firestore";
import { Material, MaterialType } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatBytes } from "@/lib/utils";
import { BookOpen, FileText, Clipboard, Download, FolderOpen } from "lucide-react";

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

const typeFilters: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "book", label: "Books" },
  { value: "material", label: "Materials" },
  { value: "activity", label: "Activities" },
];

export default function StudentMaterialsPage() {
  const { appUser } = useAuth();
  const { classes } = useClasses();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const classId = classes[0]?.id;

  useEffect(() => {
    if (!classId) return;
    getMaterials(classId).then((data) => {
      setMaterials(data);
      setLoading(false);
    });
  }, [classId]);

  const filtered =
    filter === "all"
      ? materials
      : materials.filter((m) => m.type === filter);

  const visible = filtered.filter(
    (m) =>
      m.visibleTo === "all" ||
      (Array.isArray(m.visibleTo) && appUser && m.visibleTo.includes(appUser.uid))
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Materials</h1>
        <p className="text-gray-500 text-sm mt-1">Books and study resources from your teacher</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {typeFilters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f.value
                ? "bg-purple-600 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <FolderOpen className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500 font-medium">No materials available yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((m) => (
            <Card key={m.id} className="flex flex-col hover:shadow-md transition-shadow">
              <CardContent className="flex-1 py-5">
                <div className="flex items-center gap-2 mb-3">
                  {typeIcons[m.type]}
                  <Badge variant={typeBadge[m.type] as "default"}>{m.type}</Badge>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{m.title}</h3>
                {m.description && (
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2">{m.description}</p>
                )}
                <p className="text-xs text-gray-400">
                  {m.fileName} · {formatBytes(m.fileSize)}
                </p>
                <p className="text-xs text-gray-400">Added {formatDate(m.uploadedAt)}</p>
              </CardContent>
              <div className="px-5 pb-4">
                <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                  <Button variant="outline" size="sm" className="w-full border-purple-200 text-purple-600 hover:bg-purple-50">
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </Button>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
