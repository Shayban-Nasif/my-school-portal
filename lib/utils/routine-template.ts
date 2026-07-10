import { RoutineSlot } from "../types";

// Age-4 starter weekly plan: fixed Maktab timing (Mon–Wed, Fri 6:00–7:45 PM;
// Sat–Sun 10:00–11:30 AM; Thursday off) plus short 20–25 min academic
// sessions rotating Bangla, English, Math, and General Knowledge.
export function buildDefaultRoutineSlots(): Omit<RoutineSlot, "id">[] {
  return [
    { day: "monday", startTime: "09:30", endTime: "09:55", subject: "Bangla", focus: "Letter recognition (স্বরবর্ণ/ব্যঞ্জনবর্ণ), rhymes, picture-word matching." },
    { day: "monday", startTime: "18:00", endTime: "19:45", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },

    { day: "tuesday", startTime: "09:30", endTime: "09:55", subject: "English", focus: "Alphabet & phonics sounds, simple 2–3 letter words, nursery rhymes." },
    { day: "tuesday", startTime: "18:00", endTime: "19:45", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },

    { day: "wednesday", startTime: "09:30", endTime: "09:55", subject: "Math", focus: "Counting 1–10, shapes, colors, big/small comparison, sorting games." },
    { day: "wednesday", startTime: "18:00", endTime: "19:45", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },

    { day: "thursday", startTime: "09:30", endTime: "09:55", subject: "General Knowledge", focus: "Animals, fruits, body parts, colors, community helpers." },
    { day: "thursday", startTime: "17:30", endTime: "18:00", subject: "Revision & Free Play", focus: "Maktab is off today — light review of the week's lesson, then free play." },

    { day: "friday", startTime: "09:30", endTime: "09:55", subject: "Bangla & English", focus: "Story time blending both languages — rhymes and songs for listening & speaking." },
    { day: "friday", startTime: "18:00", endTime: "19:45", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },

    { day: "saturday", startTime: "10:00", endTime: "11:30", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },
    { day: "saturday", startTime: "16:00", endTime: "16:25", subject: "Math", focus: "Reinforcement — counting, shapes, and simple matching games." },

    { day: "sunday", startTime: "10:00", endTime: "11:30", subject: "Quran (Maktab)", focus: "Maktab curriculum — Qaida/Nazera recitation, short surah memorization." },
    { day: "sunday", startTime: "16:00", endTime: "16:25", subject: "General Knowledge", focus: "Reinforcement — picture cards and simple conversation." },
  ];
}

export interface LifestyleBlock {
  startTime: string;
  endTime: string;
  label: string;
  emoji: string;
}

// Generic daily lifestyle blocks (same every day) covering the full 24h.
// Used as fallback content when no specific routine slot is booked at the
// current time — routine slots always take priority when both apply.
export const LIFESTYLE_BLOCKS: LifestyleBlock[] = [
  { startTime: "00:00", endTime: "06:30", label: "Sleeping", emoji: "🌙" },
  { startTime: "06:30", endTime: "07:00", label: "Wake Up", emoji: "☀️" },
  { startTime: "07:00", endTime: "07:45", label: "Breakfast", emoji: "🍳" },
  { startTime: "07:45", endTime: "09:30", label: "Free Play", emoji: "🧸" },
  { startTime: "09:30", endTime: "12:00", label: "Free Play / Outdoor Time", emoji: "🌳" },
  { startTime: "12:00", endTime: "13:00", label: "Lunch", emoji: "🍽️" },
  { startTime: "13:00", endTime: "15:00", label: "Nap Time", emoji: "😴" },
  { startTime: "15:00", endTime: "16:00", label: "Snack Time", emoji: "🍪" },
  { startTime: "16:00", endTime: "19:45", label: "Free Play / Family Time", emoji: "🧸" },
  { startTime: "19:45", endTime: "20:30", label: "Dinner", emoji: "🍽️" },
  { startTime: "20:30", endTime: "21:00", label: "Story Time & Wind Down", emoji: "📖" },
  { startTime: "21:00", endTime: "24:00", label: "Bedtime / Sleep", emoji: "🌙" },
];

export const DAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export const DAY_LABELS: Record<string, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

export function formatTime12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}
