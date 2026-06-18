import type { Timestamp } from "firebase/firestore";

export type ColorStatus = "red" | "yellow" | "green";
export type PotentialLevel = "High" | "Medium" | "Developing";

export type ManagerSession = {
  managerId: string;
  managerName: string;
  loginId: string;
  loginTime: string;
};

export type Outlet = {
  outletId: string;
  outletName: string;
  brandName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type Manager = {
  managerId: string;
  name: string;
  role: string;
  status: "active" | "inactive";
  demoPassword: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type StaffProfile = {
  staffId: string;
  name: string;
  role: string;
  status: "active" | "inactive";
  potentialLevel: PotentialLevel;
  primarySideJob: string;
  sideJobs: string[];
  currentFocusArea: string;
  managerNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type SkillCategory = {
  skillCategoryId: string;
  name: string;
  description: string;
  order: number;
  active: boolean;
};

export type StaffSkill = {
  skillId: string;
  skillName: string;
  score: number;
  maxScore: 10;
  colorStatus: ColorStatus;
  updatedByManagerId?: string;
  updatedByManagerName?: string;
  updatedAt?: Timestamp;
};

export type SideJobCategory = {
  sideJobId: string;
  name: string;
  description: string;
  active: boolean;
  order: number;
};

export type HourlyTask = {
  taskId: string;
  staffId: string;
  time: string;
  sortTime: number;
  taskTitle: string;
  taskDescription: string;
  completed: boolean;
  important: boolean;
  note: string;
  order: number;
  createdByManagerId?: string;
  updatedByManagerId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type CoachingNote = {
  noteId: string;
  staffId: string;
  note: string;
  category: string;
  createdByManagerId: string;
  createdByManagerName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type PotentialReview = {
  reviewId: string;
  staffId: string;
  potentialLevel: PotentialLevel;
  strengths: string[];
  weaknesses: string[];
  coachingFocus: string;
  nextSteps: string[];
  reviewedByManagerId: string;
  reviewedByManagerName: string;
  reviewedAt?: Timestamp;
};

export type TrainingProgress = {
  progressId: string;
  staffId: string;
  skillId: string;
  skillName: string;
  weekLabel: string;
  score: number;
  maxScore: 10;
  recordedAt?: Timestamp;
};

export type Report = {
  reportId: string;
  month: string;
  year: number;
  totalStaff: number;
  activeTrainees: number;
  averageSkillScore: number;
  pendingCoachingNotes: number;
  bestPerformingStaffId: string;
  staffNeedingImprovement: string[];
  generatedByManagerId: string;
  generatedAt?: Timestamp;
};

export type StaffBundle = {
  profile: StaffProfile;
  skills: StaffSkill[];
  tasks: HourlyTask[];
  notes: CoachingNote[];
  progress: TrainingProgress[];
  reviews: PotentialReview[];
};
