"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUser } from "@/lib/firebase/auth";
import { createClass } from "@/lib/firebase/firestore";
import { signIn } from "@/lib/firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, CheckCircle } from "lucide-react";

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [className, setClassName] = useState("Preschool Class 2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await createUser(email, password, name, "teacher");
      await createClass({
        name: className,
        teacherId: user.uid,
        studentIds: [],
        description: "Main class",
        academicYear: "2026",
      });
      router.push("/teacher");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message.replace("Firebase: ", "").replace(/ \(auth\/.*\)/, "") : "Setup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">EduPortal Setup</h1>
          <p className="text-gray-500 text-sm mt-1">Create your teacher account</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <form onSubmit={handleSetup} className="flex flex-col gap-4">
            <Input label="Your Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shayban Nasif" required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required />
            <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" minLength={6} required />
            <Input label="Class Name" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="e.g. Preschool Class 2026" required />
            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
            <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
              Create Account & Class
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Already have an account?{" "}
          <a href="/auth/login" className="text-indigo-600 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  );
}
