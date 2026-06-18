import {
  signInAnonymously,
  signOut
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe
} from "firebase/firestore";
import { auth } from "@/lib/firebase";
import { db } from "@/lib/firebase";
import { DEFAULT_SKILL_CATEGORIES, OUTLET_ID } from "@/lib/constants";
import { deviceInfo, getColorStatus, parseSortTime } from "@/lib/utils";
import type {
  CoachingNote,
  HourlyTask,
  ManagerSession,
  PotentialReview,
  SkillCategory,
  StaffProfile,
  StaffSkill,
  TrainingProgress
} from "@/types";

function requireDb() {
  if (!db) {
    throw new Error("Firebase is not configured. Add your Firebase keys to .env.local.");
  }
  return db;
}

function requireAuth() {
  if (!auth) {
    throw new Error("Firebase Auth is not configured. Add your Firebase keys to .env.local.");
  }
  return auth;
}

export function outletDoc() {
  return doc(requireDb(), "outlets", OUTLET_ID);
}

export async function ensureDemoManager(managerName: string) {
  if (!requireAuth().currentUser) {
    await signInAnonymously(requireAuth());
  }

  const managerId = managerName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_") || "manager_001";
  const ref = doc(requireDb(), "outlets", OUTLET_ID, "managers", managerId);
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    await setDoc(ref, {
      managerId,
      name: managerName.trim() || "Restaurant Manager",
      role: "Manager",
      status: "active",
      demoPassword: "1234",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }

  return {
    managerId,
    managerName: managerName.trim() || "Restaurant Manager"
  };
}

export async function createLoginHistory(managerId: string, managerName: string) {
  const ref = await addDoc(collection(requireDb(), "outlets", OUTLET_ID, "login_history"), {
    managerId,
    managerName,
    loginTime: serverTimestamp(),
    logoutTime: null,
    deviceInfo: deviceInfo(),
    ipAddress: null,
    status: "logged_in"
  });

  await updateDoc(ref, { loginId: ref.id });
  return ref.id;
}

export async function closeLoginHistory(session: ManagerSession) {
  await updateDoc(doc(requireDb(), "outlets", OUTLET_ID, "login_history", session.loginId), {
    logoutTime: serverTimestamp(),
    status: "logged_out"
  });
  await signOut(requireAuth());
}

export function listenStaffProfiles(callback: (staff: StaffProfile[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles"), orderBy("name")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as StaffProfile))
  );
}

export function listenSkillCategories(callback: (categories: SkillCategory[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "skill_categories"), orderBy("order")),
    (snapshot) => {
      const categories = snapshot.docs
        .map((item) => item.data() as SkillCategory)
        .filter((category) => category.active !== false);
      callback(categories.length ? categories : DEFAULT_SKILL_CATEGORIES);
    }
  );
}

function normalizeSkillCategoryId(name: string) {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || `skill_${crypto.randomUUID().slice(0, 8)}`
  );
}

export async function saveSkillCategory(category: Partial<SkillCategory> & { skillCategoryId?: string; name: string }) {
  const name = category.name.trim();
  if (!name) throw new Error("Skill category name is required.");

  const skillCategoryId = category.skillCategoryId || normalizeSkillCategoryId(name);
  await setDoc(
    doc(requireDb(), "outlets", OUTLET_ID, "skill_categories", skillCategoryId),
    {
      skillCategoryId,
      name,
      description: category.description || `${name} skill category`,
      order: category.order ?? 999,
      active: category.active ?? true,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return skillCategoryId;
}

export async function deleteSkillCategory(skillCategoryId: string) {
  await deleteDoc(doc(requireDb(), "outlets", OUTLET_ID, "skill_categories", skillCategoryId));
}

export function listenStaffSkills(staffId: string, callback: (skills: StaffSkill[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "skills"), orderBy("skillName")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as StaffSkill))
  );
}

export function listenHourlyTasks(staffId: string, callback: (tasks: HourlyTask[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "hourly_tasks"), orderBy("order")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as HourlyTask))
  );
}

export function listenCoachingNotes(staffId: string, callback: (notes: CoachingNote[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "coaching_notes"), orderBy("createdAt", "desc")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as CoachingNote))
  );
}

export function listenPotentialReviews(staffId: string, callback: (reviews: PotentialReview[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "potential_reviews"), orderBy("reviewedAt", "desc")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as PotentialReview))
  );
}

export function listenTrainingProgress(staffId: string, callback: (progress: TrainingProgress[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "training_progress"), orderBy("weekLabel")),
    (snapshot) => callback(snapshot.docs.map((item) => item.data() as TrainingProgress))
  );
}

export async function upsertStaff(profile: Partial<StaffProfile> & { staffId?: string }) {
  const staffId = profile.staffId || `staff_${crypto.randomUUID().slice(0, 8)}`;
  const sideJobs = Array.from(new Set((profile.sideJobs || []).map((job) => job.trim()).filter(Boolean)));
  const primarySideJob = profile.primarySideJob && sideJobs.includes(profile.primarySideJob)
    ? profile.primarySideJob
    : sideJobs[0] || "";

  await setDoc(
    doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId),
    {
      staffId,
      name: profile.name || "New Staff",
      role: profile.role || "Service Crew",
      status: profile.status || "active",
      potentialLevel: profile.potentialLevel || "Developing",
      primarySideJob,
      sideJobs,
      currentFocusArea: profile.currentFocusArea || "Service rhythm and guest awareness",
      managerNotes: profile.managerNotes || "",
      updatedAt: serverTimestamp(),
      createdAt: profile.createdAt || serverTimestamp()
    },
    { merge: true }
  );
  return staffId;
}

export async function updateStaffSideJobs(staffId: string, primarySideJob: string, sideJobs: string[]) {
  const normalizedSideJobs = Array.from(new Set(sideJobs.map((job) => job.trim()).filter(Boolean)));
  const normalizedPrimary = normalizedSideJobs.includes(primarySideJob) ? primarySideJob : normalizedSideJobs[0] || "";

  await updateDoc(doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId), {
    primarySideJob: normalizedPrimary,
    sideJobs: normalizedSideJobs,
    updatedAt: serverTimestamp()
  });
}

export async function deleteStaffProfile(staffId: string) {
  const subcollections = [
    "skills",
    "hourly_tasks",
    "coaching_notes",
    "potential_reviews",
    "training_progress",
    "side_jobs"
  ];

  for (const subcollectionName of subcollections) {
    const snapshot = await getDocs(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, subcollectionName));
    for (const item of snapshot.docs) {
      await deleteDoc(item.ref);
    }
  }

  await deleteDoc(doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId));
}

export async function updateSkillScore(staffId: string, skill: StaffSkill, score: number, session: ManagerSession) {
  const nextScore = Math.max(0, Math.min(10, score));
  await setDoc(
    doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "skills", skill.skillId),
    {
      ...skill,
      score: nextScore,
      colorStatus: getColorStatus(nextScore),
      updatedByManagerId: session.managerId,
      updatedByManagerName: session.managerName,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function saveHourlyTask(staffId: string, task: Partial<HourlyTask>, session: ManagerSession) {
  const taskId = task.taskId || `task_${crypto.randomUUID().slice(0, 8)}`;
  const time = task.time || "12:00 PM";
  await setDoc(
    doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "hourly_tasks", taskId),
    {
      taskId,
      staffId,
      time,
      sortTime: parseSortTime(time),
      taskTitle: task.taskTitle || "New service task",
      taskDescription: task.taskDescription || "",
      completed: Boolean(task.completed),
      important: Boolean(task.important),
      note: task.note || "",
      order: task.order || parseSortTime(time),
      createdByManagerId: task.createdByManagerId || session.managerId,
      updatedByManagerId: session.managerId,
      createdAt: task.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function deleteHourlyTask(staffId: string, taskId: string) {
  await deleteDoc(doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "hourly_tasks", taskId));
}

export async function reorderHourlyTasks(staffId: string, tasks: HourlyTask[]) {
  const batch = writeBatch(requireDb());
  tasks.forEach((task, index) => {
    batch.update(doc(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "hourly_tasks", task.taskId), {
      order: index + 1,
      updatedAt: serverTimestamp()
    });
  });
  await batch.commit();
}

export async function addCoachingNote(staffId: string, note: string, category: string, session: ManagerSession) {
  const ref = await addDoc(collection(requireDb(), "outlets", OUTLET_ID, "staff_profiles", staffId, "coaching_notes"), {
    staffId,
    note,
    category,
    createdByManagerId: session.managerId,
    createdByManagerName: session.managerName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await updateDoc(ref, { noteId: ref.id });
}
