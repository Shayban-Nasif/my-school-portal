"use client";

import { useEffect, useState } from "react";
import { getClasses } from "../firebase/firestore";
import { Class } from "../types";

export function useClasses() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getClasses().then((data) => {
      setClasses(data);
      setLoading(false);
    });
  }, []);

  return { classes, loading };
}
