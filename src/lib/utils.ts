import type { ColorStatus, StaffSkill } from "@/types";

export function getColorStatus(score: number): ColorStatus {
  if (score <= 4) return "red";
  if (score <= 6) return "yellow";
  return "green";
}

export function statusClasses(status: ColorStatus) {
  return {
    red: "border-red-500/40 bg-red-500/10 text-red-200",
    yellow: "border-gold/50 bg-gold/10 text-gold",
    green: "border-emerald/40 bg-emerald/10 text-emerald-100"
  }[status];
}

export function formatPercent(value: number, max = 10) {
  return `${Math.round((value / max) * 100)}%`;
}

export function averageScore(skills: StaffSkill[]) {
  if (!skills.length) return 0;
  return skills.reduce((total, skill) => total + skill.score, 0) / skills.length;
}

export function parseSortTime(time: string) {
  const match = time.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return Date.now();
  let hour = Number(match[1]);
  const minute = Number(match[2] || "0");
  const period = match[3].toUpperCase();
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  return hour * 100 + minute;
}

export function deviceInfo() {
  if (typeof navigator === "undefined") return "Unknown device";
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const device = coarse ? "Phone / Tablet" : "Desktop";
  return `${device} / ${navigator.userAgent}`;
}

export function currencyFreeDate() {
  return new Intl.DateTimeFormat("en-SG", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date());
}
