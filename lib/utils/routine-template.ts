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
