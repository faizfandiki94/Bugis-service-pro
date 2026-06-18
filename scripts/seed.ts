import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { doc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";
import { DEFAULT_SIDE_JOBS, DEFAULT_SKILL_CATEGORIES, OUTLET_ID } from "../src/lib/constants";
import { getColorStatus } from "../src/lib/utils";

function loadEnvFile() {
  const envPath = join(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    process.env[match[1]] ||= match[2].replace(/^"|"$/g, "");
  }
}

loadEnvFile();

const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
});

const db = getFirestore(app);
const auth = getAuth(app);

const staff = [
  {
    staffId: "staff_a",
    name: "Staff A",
    role: "Service Crew",
    potentialLevel: "High",
    primarySideJob: "Cashier",
    sideJobs: ["Cashier", "Bill Presenter", "Takeaway Packing"],
    currentFocusArea: "Cleanliness routine and floor awareness",
    managerNotes: "Strong cashier potential but needs coaching in cleanliness service area.",
    scores: {
      cashier: 6,
      greeting_guests: 8,
      tray_carrying: 7,
      order_taking: 6,
      cleanliness_service_area: 4,
      upselling: 5,
      product_knowledge: 6,
      service_mindset: 7,
      efficiency: 6
    }
  },
  {
    staffId: "aisyah",
    name: "Aisyah",
    role: "Senior Service Crew",
    potentialLevel: "High",
    primarySideJob: "Runner Support",
    sideJobs: ["Runner Support", "Table Setup"],
    currentFocusArea: "Mentoring new staff during first seating",
    managerNotes: "Consistent guest warmth and strong table awareness.",
    scores: {
      cashier: 7,
      greeting_guests: 9,
      tray_carrying: 8,
      order_taking: 8,
      cleanliness_service_area: 7,
      upselling: 7,
      product_knowledge: 8,
      service_mindset: 9,
      efficiency: 8
    }
  },
  {
    staffId: "hafiz",
    name: "Hafiz",
    role: "Service Crew",
    potentialLevel: "Medium",
    primarySideJob: "Beverage Station Refill",
    sideJobs: ["Beverage Station Refill", "Bar Support"],
    currentFocusArea: "Order confirmation and beverage timing",
    managerNotes: "Reliable runner, improving in guest communication.",
    scores: {
      cashier: 5,
      greeting_guests: 6,
      tray_carrying: 8,
      order_taking: 5,
      cleanliness_service_area: 6,
      upselling: 4,
      product_knowledge: 5,
      service_mindset: 6,
      efficiency: 8
    }
  },
  {
    staffId: "nurul",
    name: "Nurul",
    role: "Trainee",
    potentialLevel: "Developing",
    primarySideJob: "Hostess Support",
    sideJobs: ["Hostess Support", "Greeting Guests"],
    currentFocusArea: "Tray confidence and table reset flow",
    managerNotes: "Needs repetition but responds well to coaching.",
    scores: {
      cashier: 3,
      greeting_guests: 6,
      tray_carrying: 4,
      order_taking: 5,
      cleanliness_service_area: 5,
      upselling: 3,
      product_knowledge: 4,
      service_mindset: 6,
      efficiency: 5
    }
  },
  {
    staffId: "daniel",
    name: "Daniel",
    role: "Service Crew",
    potentialLevel: "Medium",
    primarySideJob: "Busser",
    sideJobs: ["Busser", "Restock Side Station"],
    currentFocusArea: "Peak-hour prioritization and upselling",
    managerNotes: "Strong closer, needs sharper service pacing.",
    scores: {
      cashier: 5,
      greeting_guests: 5,
      tray_carrying: 7,
      order_taking: 6,
      cleanliness_service_area: 8,
      upselling: 4,
      product_knowledge: 6,
      service_mindset: 5,
      efficiency: 6
    }
  }
] as const;

const staffATasks = [
  ["12:00 PM", 1200, "Opening floor check and table setup"],
  ["1:00 PM", 1300, "Welcome guests and monitor seating flow"],
  ["2:00 PM", 1400, "Beverage station refill"],
  ["3:00 PM", 1500, "Cashier backup and menu knowledge check"],
  ["4:00 PM", 1600, "Restock cutlery and side station"],
  ["5:00 PM", 1700, "Peak-hour preparation briefing"],
  ["6:00 PM", 1800, "Support table service and guest follow-up"],
  ["7:00 PM", 1900, "Monitor cleanliness of service area"],
  ["8:00 PM", 2000, "Refill condiments and check dining section"],
  ["8:30 PM", 2030, "Start preparing example soda water for table"],
  ["9:00 PM", 2100, "Prepare soda water and assist drink running"],
  ["10:00 PM", 2200, "Closing side jobs and final floor sweep"],
  ["11:00 PM", 2300, "Shift close and manager handover"]
] as const;

async function seed() {
  await signInAnonymously(auth);

  await setDoc(doc(db, "outlets", OUTLET_ID), {
    outletId: OUTLET_ID,
    outletName: "Bugis Junction",
    brandName: "Bugis Service Pro",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await setDoc(doc(db, "outlets", OUTLET_ID, "managers", "manager_001"), {
    managerId: "manager_001",
    name: "Restaurant Manager",
    role: "Manager",
    status: "active",
    demoPassword: "1234",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  for (const category of DEFAULT_SKILL_CATEGORIES) {
    await setDoc(doc(db, "outlets", OUTLET_ID, "skill_categories", category.skillCategoryId), category);
  }

  for (const sideJob of DEFAULT_SIDE_JOBS) {
    await setDoc(doc(db, "outlets", OUTLET_ID, "side_job_categories", sideJob.sideJobId), {
      ...sideJob,
      createdAt: serverTimestamp()
    });
  }

  for (const item of staff) {
    await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", item.staffId), {
      staffId: item.staffId,
      name: item.name,
      role: item.role,
      status: "active",
      potentialLevel: item.potentialLevel,
      primarySideJob: item.primarySideJob,
      sideJobs: item.sideJobs,
      currentFocusArea: item.currentFocusArea,
      managerNotes: item.managerNotes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    for (const category of DEFAULT_SKILL_CATEGORIES) {
      const score = item.scores[category.skillCategoryId as keyof typeof item.scores] ?? 5;
      await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", item.staffId, "skills", category.skillCategoryId), {
        skillId: category.skillCategoryId,
        skillName: category.name,
        score,
        maxScore: 10,
        colorStatus: getColorStatus(score),
        updatedByManagerId: "manager_001",
        updatedByManagerName: "Restaurant Manager",
        updatedAt: serverTimestamp()
      });
    }
  }

  for (const [index, task] of staffATasks.entries()) {
    const [time, sortTime, taskTitle] = task;
    await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", "staff_a", "hourly_tasks", `task_${sortTime}`), {
      taskId: `task_${sortTime}`,
      staffId: "staff_a",
      time,
      sortTime,
      taskTitle,
      taskDescription: sortTime === 2030 ? "Special reminder before 9 PM beverage preparation." : "",
      completed: false,
      important: sortTime === 2030,
      note: sortTime === 2030 ? "Special reminder" : "",
      order: index + 1,
      createdByManagerId: "manager_001",
      updatedByManagerId: "manager_001",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }

  await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", "staff_a", "coaching_notes", "note_001"), {
    noteId: "note_001",
    staffId: "staff_a",
    note: "Staff A shows good initiative during peak hours. Continue to coach on upselling and guest engagement.",
    category: "Service Performance",
    createdByManagerId: "manager_001",
    createdByManagerName: "Restaurant Manager",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", "staff_a", "potential_reviews", "review_001"), {
    reviewId: "review_001",
    staffId: "staff_a",
    potentialLevel: "High",
    strengths: ["Cashier handling", "Guest communication", "Fast learner"],
    weaknesses: ["Cleanliness service area", "Floor awareness"],
    coachingFocus: "Improve cleanliness routine and floor awareness during peak hours.",
    nextSteps: [
      "Assign cleanliness checklist practice",
      "Observe floor area every 30 minutes",
      "Pair with senior staff during peak period"
    ],
    reviewedByManagerId: "manager_001",
    reviewedByManagerName: "Restaurant Manager",
    reviewedAt: serverTimestamp()
  });

  for (let week = 1; week <= 8; week += 1) {
    const score = week === 1 ? 3 : Math.min(6, 3 + (week - 1) * 0.5);
    await setDoc(doc(db, "outlets", OUTLET_ID, "staff_profiles", "staff_a", "training_progress", `cashier_week_${week}`), {
      progressId: `cashier_week_${week}`,
      staffId: "staff_a",
      skillId: "cashier",
      skillName: "Cashier",
      weekLabel: `Week ${week}`,
      score,
      maxScore: 10,
      recordedAt: serverTimestamp()
    });
  }

  await setDoc(doc(db, "outlets", OUTLET_ID, "reports", "report_2026_06"), {
    reportId: "report_2026_06",
    month: "June",
    year: 2026,
    totalStaff: 5,
    activeTrainees: 2,
    averageSkillScore: 62,
    pendingCoachingNotes: 8,
    bestPerformingStaffId: "staff_a",
    staffNeedingImprovement: ["daniel"],
    generatedByManagerId: "manager_001",
    generatedAt: serverTimestamp()
  });
}

seed()
  .then(() => {
    console.log("Bugis Service Pro demo data seeded.");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
