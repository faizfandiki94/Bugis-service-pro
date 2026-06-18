"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ElementType, FormEvent, ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  BarChart3,
  BookOpenCheck,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  ChevronDown,
  Crown,
  Gauge,
  GripVertical,
  LayoutDashboard,
  LineChart,
  LogOut,
  MessageSquareText,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users
} from "lucide-react";
import { DEMO_PASSWORD, DEFAULT_SIDE_JOBS, DEFAULT_SKILL_CATEGORIES } from "@/lib/constants";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  addCoachingNote,
  closeLoginHistory,
  createLoginHistory,
  deleteSkillCategory,
  deleteHourlyTask,
  deleteStaffProfile,
  ensureDemoManager,
  listenCoachingNotes,
  listenHourlyTasks,
  listenPotentialReviews,
  listenSkillCategories,
  listenStaffProfiles,
  listenStaffSkills,
  listenTrainingProgress,
  reorderHourlyTasks,
  saveHourlyTask,
  saveSkillCategory,
  updateSkillScore,
  updateStaffSideJobs,
  upsertStaff
} from "@/lib/firestore";
import { clearSession, readSession, saveSession } from "@/lib/session";
import { averageScore, currencyFreeDate, formatPercent, getColorStatus, statusClasses } from "@/lib/utils";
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

type ViewKey =
  | "dashboard"
  | "staff"
  | "skills"
  | "graphs"
  | "potential"
  | "sideJobs"
  | "planner"
  | "coaching"
  | "reports"
  | "settings";

type StaffData = {
  skills: StaffSkill[];
  tasks: HourlyTask[];
  notes: CoachingNote[];
  reviews: PotentialReview[];
  progress: TrainingProgress[];
};

type SaveStatus = "idle" | "saving" | "saved" | "failed";

const views: { key: ViewKey; label: string; icon: ElementType }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "staff", label: "Staff Profiles", icon: Users },
  { key: "skills", label: "Skill Matrix", icon: BookOpenCheck },
  { key: "graphs", label: "Performance Graphs", icon: LineChart },
  { key: "potential", label: "Potential Review", icon: Star },
  { key: "sideJobs", label: "Side Jobs", icon: BriefcaseBusiness },
  { key: "planner", label: "Hourly Planner", icon: CalendarClock },
  { key: "coaching", label: "Coaching Notes", icon: MessageSquareText },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: Settings }
];

const emptyStaffData: StaffData = {
  skills: [],
  tasks: [],
  notes: [],
  reviews: [],
  progress: []
};

export default function Home() {
  const [session, setSession] = useState<ManagerSession | null>(null);
  const [view, setView] = useState<ViewKey>("dashboard");
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [categories, setCategories] = useState<SkillCategory[]>(DEFAULT_SKILL_CATEGORIES);
  const [selectedStaffId, setSelectedStaffId] = useState("staff_a");
  const [staffData, setStaffData] = useState<Record<string, StaffData>>({});
  const selectedStaff = staff.find((item) => item.staffId === selectedStaffId) || staff[0];
  const selectedData = selectedStaff ? staffData[selectedStaff.staffId] || emptyStaffData : emptyStaffData;

  useEffect(() => {
    setSession(readSession());
  }, []);

  useEffect(() => {
    if (!session || !isFirebaseConfigured) return;

    const unsubscribers = [
      listenStaffProfiles((profiles) => {
        setStaff(profiles);
        if (!profiles.some((profile) => profile.staffId === selectedStaffId) && profiles[0]) {
          setSelectedStaffId(profiles[0].staffId);
        }
      }),
      listenSkillCategories(setCategories)
    ];

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [session, selectedStaffId]);

  useEffect(() => {
    if (!session || !isFirebaseConfigured || !staff.length) return;

    const unsubscribers = staff.flatMap((profile) => [
      listenStaffSkills(profile.staffId, (skills) =>
        setStaffData((current) => ({
          ...current,
          [profile.staffId]: { ...(current[profile.staffId] || emptyStaffData), skills }
        }))
      ),
      listenHourlyTasks(profile.staffId, (tasks) =>
        setStaffData((current) => ({
          ...current,
          [profile.staffId]: { ...(current[profile.staffId] || emptyStaffData), tasks }
        }))
      ),
      listenCoachingNotes(profile.staffId, (notes) =>
        setStaffData((current) => ({
          ...current,
          [profile.staffId]: { ...(current[profile.staffId] || emptyStaffData), notes }
        }))
      ),
      listenTrainingProgress(profile.staffId, (progress) =>
        setStaffData((current) => ({
          ...current,
          [profile.staffId]: { ...(current[profile.staffId] || emptyStaffData), progress }
        }))
      ),
      listenPotentialReviews(profile.staffId, (reviews) =>
        setStaffData((current) => ({
          ...current,
          [profile.staffId]: { ...(current[profile.staffId] || emptyStaffData), reviews }
        }))
      )
    ]);

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [session, staff]);

  const summary = useMemo(() => {
    const allSkills = Object.values(staffData).flatMap((data) => data.skills);
    const allNotes = Object.values(staffData).flatMap((data) => data.notes);
    return {
      totalStaff: staff.length,
      activeTrainees: staff.filter((profile) => profile.role.toLowerCase().includes("trainee")).length,
      averageSkillScore: allSkills.length ? Math.round((allSkills.reduce((sum, skill) => sum + skill.score, 0) / allSkills.length) * 10) : 0,
      pendingCoachingNotes: Math.max(0, 8 - allNotes.length)
    };
  }, [staff, staffData]);

  if (!session) {
    return <LoginScreen onLogin={setSession} />;
  }

  return (
    <main className="luxury-app min-h-screen px-4 py-4 text-cream sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4 lg:flex-row">
        <aside className="luxury-sidebar glass-panel sticky top-4 h-fit rounded-[28px] p-4 lg:w-72">
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="brand-emblem flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/20 shadow-glow">
              <Crown className="h-6 w-6 text-gold" />
            </div>
            <div>
              <p className="font-serif text-xl font-semibold uppercase tracking-[0.08em] gold-text">Bugis Service Pro</p>
              <p className="text-xs uppercase tracking-[0.24em] text-cream/50">Bugis Junction</p>
            </div>
          </div>

          <nav className="mt-5 grid gap-1">
            {views.map((item) => {
              const Icon = item.icon;
              const active = view === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setView(item.key)}
                  data-active={active}
                  className={`luxury-nav-button flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm transition ${
                    active
                      ? "border border-gold/30 bg-gold/10 text-gold shadow-glow"
                      : "text-cream/70 hover:bg-cream/10 hover:text-cream"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 rounded-3xl border border-cream/10 bg-black/25 p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-cream/40">Manager</p>
            <p className="mt-1 font-medium text-cream">{session.managerName}</p>
            <p className="mt-1 text-xs text-cream/50">{currencyFreeDate()}</p>
            <button
              onClick={async () => {
                await closeLoginHistory(session);
                clearSession();
                setSession(null);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-burgundy/50 bg-burgundy/25 px-3 py-2 text-sm text-cream transition hover:bg-burgundy/40"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <TopBar staff={staff} selectedStaffId={selectedStaffId} onSelectStaff={setSelectedStaffId} />

          {!isFirebaseConfigured ? (
            <SetupNotice />
          ) : (
            <div className="mt-4">
              {view === "dashboard" && (
                <Dashboard
                  summary={summary}
                  staff={staff}
                  staffData={staffData}
                  categories={categories}
                  onStaffSelect={(id) => {
                    setSelectedStaffId(id);
                    setView("planner");
                  }}
                />
              )}
              {view === "staff" && <StaffProfiles staff={staff} staffData={staffData} />}
              {view === "skills" && selectedStaff && (
                <SkillMatrix staff={staff} staffData={staffData} categories={categories} session={session} />
              )}
              {view === "graphs" && selectedStaff && (
                <PerformanceGraphs selectedStaff={selectedStaff} data={selectedData} staffData={staffData} />
              )}
              {view === "potential" && selectedStaff && <PotentialReview staff={selectedStaff} data={selectedData} />}
              {view === "sideJobs" && <SideJobs staff={staff} />}
              {view === "planner" && selectedStaff && (
                <HourlyPlanner staff={selectedStaff} data={selectedData} session={session} />
              )}
              {view === "coaching" && selectedStaff && (
                <CoachingNotes staff={selectedStaff} data={selectedData} session={session} />
              )}
              {view === "reports" && <Reports summary={summary} staff={staff} staffData={staffData} />}
              {view === "settings" && <SettingsPanel session={session} />}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function LoginScreen({ onLogin }: { onLogin: (session: ManagerSession) => void }) {
  const [managerName, setManagerName] = useState("Restaurant Manager");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== DEMO_PASSWORD) {
      setError("Use demo password 1234.");
      return;
    }
    if (!isFirebaseConfigured) {
      setError("Add Firebase keys to .env.local before logging in.");
      return;
    }
    setLoading(true);
    try {
      const manager = await ensureDemoManager(managerName);
      const loginId = await createLoginHistory(manager.managerId, manager.managerName);
      const nextSession = {
        managerId: manager.managerId,
        managerName: manager.managerName,
        loginId,
        loginTime: new Date().toISOString()
      };
      saveSession(nextSession);
      onLogin(nextSession);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="luxury-login grid min-h-screen place-items-center px-5 py-10 text-cream">
      <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="login-hero glass-panel flex min-h-[620px] flex-col justify-between rounded-[34px] p-8 sm:p-10">
          <div>
            <div className="mb-12 flex items-center gap-4">
              <div className="brand-emblem flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/15">
                <Crown className="h-6 w-6 text-gold" />
              </div>
              <p className="font-serif text-xl uppercase tracking-[0.16em] text-gold">Bugis Service Pro</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm text-gold">
              <Sparkles className="h-4 w-4" />
              Premium hospitality operations
            </div>
            <h1 className="mt-8 max-w-2xl font-serif text-5xl font-semibold leading-tight gold-text sm:text-7xl">
              Bugis Service Pro
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-cream/70">
              Manager training control for service teams, skill coaching, hourly task rhythm, and live Firestore sync across every device.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Realtime", "onSnapshot sync"],
              ["Training", "scores and coaching"],
              ["Service", "hourly floor tasks"]
            ].map(([label, value]) => (
              <div key={label} className="rounded-3xl border border-cream/10 bg-black/25 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-cream/40">{label}</p>
                <p className="mt-2 text-sm text-cream/80">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <form onSubmit={handleLogin} className="login-card glass-panel rounded-[34px] p-8 shadow-panel sm:p-10">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-gold/15 shadow-glow">
            <ShieldCheck className="h-7 w-7 text-gold" />
          </div>
          <h2 className="mt-7 text-center font-serif text-4xl font-semibold">Manager Login</h2>
          <div className="mx-auto mt-4 h-px w-44 bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
          <p className="mx-auto mt-5 max-w-sm text-center text-sm leading-6 text-cream/70">
            Demo access is manager-only. The password is checked before an authenticated Firebase session is opened.
          </p>

          <label className="mt-8 block text-sm text-cream/70">
            Manager ID
            <input
              value={managerName}
              onChange={(event) => setManagerName(event.target.value)}
              className="luxury-input mt-2 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 text-cream outline-none ring-gold/30 transition focus:border-gold/50 focus:ring-4"
              placeholder="Restaurant Manager"
            />
          </label>
          <label className="mt-5 block text-sm text-cream/70">
            Password
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="luxury-input mt-2 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 text-cream outline-none ring-gold/30 transition focus:border-gold/50 focus:ring-4"
              placeholder="1234"
              type="password"
            />
          </label>

          {error && <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}

          <button
            disabled={loading}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-5 py-4 font-semibold uppercase tracking-[0.08em] text-ink shadow-glow transition hover:bg-[#e9c678] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Crown className="h-5 w-5" />
            {loading ? "Opening dashboard..." : "Enter Dashboard"}
          </button>
        </form>
      </div>
    </main>
  );
}

function TopBar({
  staff,
  selectedStaffId,
  onSelectStaff
}: {
  staff: StaffProfile[];
  selectedStaffId: string;
  onSelectStaff: (staffId: string) => void;
}) {
  return (
    <header className="luxury-header glass-panel rounded-[28px] p-5 sm:flex sm:items-center sm:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-gold/70">Manager Workspace</p>
        <h2 className="mt-1 font-serif text-4xl font-semibold gold-text">Restaurant service training command</h2>
      </div>
      <label className="mt-4 flex items-center gap-2 rounded-2xl border border-cream/10 bg-black/25 px-3 py-2 sm:mt-0">
        <Users className="h-4 w-4 text-gold" />
        <select
          value={selectedStaffId}
          onChange={(event) => onSelectStaff(event.target.value)}
          className="bg-transparent text-sm text-cream outline-none"
        >
          {staff.map((profile) => (
            <option key={profile.staffId} value={profile.staffId} className="bg-charcoal">
              {profile.name}
            </option>
          ))}
        </select>
        <ChevronDown className="h-4 w-4 text-cream/40" />
      </label>
    </header>
  );
}

function SetupNotice() {
  return (
    <section className="glass-panel mt-4 rounded-[28px] p-8">
      <h2 className="font-serif text-3xl font-semibold text-gold">Firebase setup needed</h2>
      <p className="mt-3 max-w-3xl leading-7 text-cream/70">
        Add your Firebase client keys to <span className="text-gold">.env.local</span>, enable Firestore and Anonymous Authentication, then seed the demo data. The app does not use localStorage as a database.
      </p>
      <div className="mt-6 grid gap-3 text-sm text-cream/70 md:grid-cols-3">
        <div className="rounded-2xl border border-cream/10 bg-black/25 p-4">1. Copy .env.example to .env.local</div>
        <div className="rounded-2xl border border-cream/10 bg-black/25 p-4">2. Run npm install and npm run seed</div>
        <div className="rounded-2xl border border-cream/10 bg-black/25 p-4">3. Run npm run dev</div>
      </div>
    </section>
  );
}

function Dashboard({
  summary,
  staff,
  staffData,
  categories,
  onStaffSelect
}: {
  summary: { totalStaff: number; activeTrainees: number; averageSkillScore: number; pendingCoachingNotes: number };
  staff: StaffProfile[];
  staffData: Record<string, StaffData>;
  categories: SkillCategory[];
  onStaffSelect: (staffId: string) => void;
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={Users} label="Total Staff" value={summary.totalStaff.toString()} />
        <SummaryCard icon={Gauge} label="Active Trainees" value={summary.activeTrainees.toString()} />
        <SummaryCard icon={BarChart3} label="Average Skill Score" value={`${summary.averageSkillScore}%`} />
        <SummaryCard icon={MessageSquareText} label="Pending Coaching Notes" value={summary.pendingCoachingNotes.toString()} />
      </div>

      <section className="premium-card glass-panel overflow-hidden rounded-[28px]">
        <div className="border-b border-cream/10 p-5">
          <h3 className="font-serif text-2xl font-semibold">Staff Training Overview</h3>
          <p className="mt-1 text-sm text-cream/60">Live skill scores update immediately when changed on another device.</p>
        </div>
        <div className="thin-scrollbar overflow-x-auto">
          <table className="premium-table w-full min-w-[980px] border-collapse text-sm">
            <thead className="bg-black/30 text-left text-xs uppercase tracking-[0.18em] text-cream/50">
              <tr>
                <th className="px-5 py-4">Staff</th>
                <th className="px-5 py-4">Side Job</th>
                <th className="px-5 py-4">Potential</th>
                {categories.slice(0, 6).map((category) => (
                  <th key={category.skillCategoryId} className="px-5 py-4">
                    {category.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((profile) => {
                const data = staffData[profile.staffId] || emptyStaffData;
                return (
                  <tr key={profile.staffId} className="border-t border-cream/10 transition hover:bg-cream/5">
                    <td className="px-5 py-4">
                      <button onClick={() => onStaffSelect(profile.staffId)} className="font-medium text-gold hover:underline">
                        {profile.name}
                      </button>
                      <p className="text-xs text-cream/50">{profile.role}</p>
                    </td>
                    <td className="px-5 py-4 text-cream/70">{profile.primarySideJob}</td>
                    <td className="px-5 py-4">
                      <Pill>{profile.potentialLevel}</Pill>
                    </td>
                    {categories.slice(0, 6).map((category) => {
                      const skill = data.skills.find((item) => item.skillId === category.skillCategoryId);
                      return (
                        <td key={category.skillCategoryId} className="px-5 py-4">
                          {skill ? <ScoreBar skill={skill} /> : <span className="text-cream/30">-</span>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value }: { icon: ElementType; label: string; value: string }) {
  return (
    <div className="premium-card glass-panel rounded-[28px] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-cream/60">{label}</p>
        <div className="rounded-2xl border border-gold/25 bg-gold/10 p-3">
          <Icon className="h-5 w-5 text-gold" />
        </div>
      </div>
      <p className="mt-4 font-serif text-4xl font-semibold">{value}</p>
    </div>
  );
}

function StaffProfiles({ staff, staffData }: { staff: StaffProfile[]; staffData: Record<string, StaffData> }) {
  const [name, setName] = useState("");
  const [editingSideJobsFor, setEditingSideJobsFor] = useState<string | null>(null);
  const [deletingStaffId, setDeletingStaffId] = useState<string | null>(null);
  const editingStaff = staff.find((profile) => profile.staffId === editingSideJobsFor) || null;
  const deletingStaff = staff.find((profile) => profile.staffId === deletingStaffId) || null;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <section className="grid gap-4 md:grid-cols-2">
        {staff.map((profile) => {
          const data = staffData[profile.staffId] || emptyStaffData;
          return (
            <div key={profile.staffId} className="premium-card glass-panel rounded-[28px] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-semibold">{profile.name}</h3>
                  <p className="mt-1 text-sm text-cream/60">{profile.role}</p>
                </div>
                <Pill>{profile.potentialLevel}</Pill>
              </div>
              <p className="mt-5 text-sm leading-6 text-cream/70">{profile.currentFocusArea}</p>
              <div className="mt-5 rounded-2xl border border-gold/20 bg-gold/10 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-gold/70">Primary Side Job</p>
                <p className="mt-2 font-medium text-cream">{profile.primarySideJob || profile.sideJobs[0] || "No side job assigned"}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {profile.sideJobs.length ? (
                  profile.sideJobs.map((job) => <Pill key={job}>{job}</Pill>)
                ) : (
                  <span className="text-sm text-cream/45">No side jobs assigned</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setEditingSideJobsFor(profile.staffId)}
                className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm font-medium text-gold transition hover:bg-gold/20"
              >
                <Pencil className="h-4 w-4" />
                Edit side jobs
              </button>
              <button
                type="button"
                onClick={() => setDeletingStaffId(profile.staffId)}
                className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200 transition hover:bg-red-500/20"
              >
                <Trash2 className="h-4 w-4" />
                Delete staff
              </button>
              <div className="mt-5 rounded-2xl border border-cream/10 bg-black/20 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-cream/40">Average Score</p>
                <p className="mt-2 text-2xl font-semibold text-gold">{averageScore(data.skills).toFixed(1)}/10</p>
              </div>
            </div>
          );
        })}
      </section>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!name.trim()) return;
          await upsertStaff({ name });
          setName("");
        }}
        className="premium-card glass-panel h-fit rounded-[28px] p-5"
      >
        <h3 className="font-serif text-2xl font-semibold">Add Staff</h3>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New staff name"
          className="mt-5 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
        />
        <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-ink">
          <Plus className="h-4 w-4" />
          Add Staff
        </button>
      </form>
      {editingStaff && <SideJobEditorModal staff={editingStaff} onClose={() => setEditingSideJobsFor(null)} />}
      {deletingStaff && (
        <DeleteStaffModal staff={deletingStaff} onClose={() => setDeletingStaffId(null)} />
      )}
    </div>
  );
}

function DeleteStaffModal({ staff, onClose }: { staff: StaffProfile; onClose: () => void }) {
  const [status, setStatus] = useState<SaveStatus>("idle");

  async function confirmDelete() {
    setStatus("saving");
    try {
      await deleteStaffProfile(staff.staffId);
      setStatus("saved");
      onClose();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="login-card glass-panel w-full max-w-lg rounded-[28px] p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-red-200">Delete Staff</p>
        <h3 className="mt-2 font-serif text-3xl font-semibold">{staff.name}</h3>
        <p className="mt-4 text-sm leading-6 text-cream/70">
          This will remove the staff profile and related training data, including skills, hourly tasks, coaching notes,
          potential reviews, and training progress.
        </p>
        {status === "failed" && (
          <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            Failed to delete staff. Check Firebase permissions and try again.
          </p>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            disabled={status === "saving"}
            className="rounded-2xl border border-cream/10 px-4 py-3 text-sm font-medium text-cream/80 hover:bg-cream/10 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={status === "saving"}
            className="flex items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-100 hover:bg-red-500/25 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            {status === "saving" ? "Deleting..." : "Delete staff"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SideJobEditorModal({ staff, onClose }: { staff: StaffProfile; onClose: () => void }) {
  const [sideJobs, setSideJobs] = useState<string[]>(staff.sideJobs || []);
  const [primarySideJob, setPrimarySideJob] = useState(staff.primarySideJob || staff.sideJobs[0] || "");
  const [customSideJob, setCustomSideJob] = useState("");
  const [saving, setSaving] = useState(false);
  const sideJobOptions = Array.from(
    new Set([...DEFAULT_SIDE_JOBS.map((job) => job.name), ...(staff.sideJobs || []), staff.primarySideJob].filter(Boolean))
  );

  function toggleSideJob(job: string) {
    setSideJobs((current) => {
      if (current.includes(job)) {
        const next = current.filter((item) => item !== job);
        if (primarySideJob === job) setPrimarySideJob(next[0] || "");
        return next;
      }

      const next = [...current, job];
      if (!primarySideJob) setPrimarySideJob(job);
      return next;
    });
  }

  function addCustomSideJob() {
    const nextJob = customSideJob.trim();
    if (!nextJob) return;
    setSideJobs((current) => (current.includes(nextJob) ? current : [...current, nextJob]));
    if (!primarySideJob) setPrimarySideJob(nextJob);
    setCustomSideJob("");
  }

  async function saveChanges(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    await updateStaffSideJobs(staff.staffId, primarySideJob, sideJobs);
    setSaving(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <form onSubmit={saveChanges} className="login-card glass-panel w-full max-w-xl rounded-[28px] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-gold/70">Edit Side Jobs</p>
            <h3 className="mt-2 font-serif text-3xl font-semibold">{staff.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-2xl border border-cream/10 px-4 py-2 text-sm text-cream/70 hover:bg-cream/10">
            Close
          </button>
        </div>

        <label className="mt-6 block text-sm text-cream/70">
          Primary side job
          <select
            value={primarySideJob}
            onChange={(event) => setPrimarySideJob(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 text-cream outline-none focus:border-gold/50"
          >
            <option value="" className="bg-charcoal">
              No primary side job
            </option>
            {sideJobs.map((job) => (
              <option key={job} value={job} className="bg-charcoal">
                {job}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {sideJobOptions.map((job) => (
            <label key={job} className="flex items-center gap-3 rounded-2xl border border-cream/10 bg-black/20 px-4 py-3 text-sm text-cream/80">
              <input type="checkbox" checked={sideJobs.includes(job)} onChange={() => toggleSideJob(job)} />
              {job}
            </label>
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          <input
            value={customSideJob}
            onChange={(event) => setCustomSideJob(event.target.value)}
            placeholder="Add custom side job"
            className="min-w-0 flex-1 rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
          />
          <button type="button" onClick={addCustomSideJob} className="rounded-2xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm font-medium text-gold">
            Add
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {sideJobs.map((job) => (
            <span key={job} className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs text-gold">
              {job}
              <button type="button" onClick={() => toggleSideJob(job)} className="text-cream/60 hover:text-cream">
                Remove
              </button>
            </span>
          ))}
        </div>

        <button disabled={saving} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-ink disabled:opacity-60">
          <Check className="h-4 w-4" />
          {saving ? "Saving..." : "Save side jobs"}
        </button>
      </form>
    </div>
  );
}

function SkillMatrix({
  staff,
  staffData,
  categories,
  session
}: {
  staff: StaffProfile[];
  staffData: Record<string, StaffData>;
  categories: SkillCategory[];
  session: ManagerSession;
}) {
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  return (
    <section className="premium-card glass-panel overflow-hidden rounded-[28px]">
      <div className="border-b border-cream/10 p-5 sm:flex sm:items-center sm:justify-between">
        <div>
          <h3 className="font-serif text-2xl font-semibold">Skill Matrix</h3>
          <p className="mt-1 text-sm text-cream/60">Scores and skill columns are saved to Firestore and pushed live through realtime listeners.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCategoryManager(true)}
          className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm font-medium text-gold transition hover:bg-gold/20 sm:mt-0"
        >
          <Pencil className="h-4 w-4" />
          Manage skills
        </button>
      </div>
      <div className="thin-scrollbar overflow-x-auto">
        <table className="premium-table w-full min-w-[1100px] text-sm">
          <thead className="bg-black/30 text-left text-xs uppercase tracking-[0.16em] text-cream/50">
            <tr>
              <th className="px-5 py-4">Staff</th>
              {categories.map((category) => (
                <th key={category.skillCategoryId} className="px-5 py-4">
                  {category.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {staff.map((profile) => {
              const data = staffData[profile.staffId] || emptyStaffData;
              return (
                <tr key={profile.staffId} className="border-t border-cream/10">
                  <td className="px-5 py-4 font-medium text-gold">{profile.name}</td>
                  {categories.map((category) => {
                    const existingSkill = data.skills.find((item) => item.skillId === category.skillCategoryId);
                    const skill = existingSkill
                      ? {
                          ...existingSkill,
                          skillId: category.skillCategoryId,
                          skillName: category.name,
                          maxScore: 10 as const,
                          colorStatus: getColorStatus(existingSkill.score)
                        }
                      : {
                        skillId: category.skillCategoryId,
                        skillName: category.name,
                        score: 0,
                        maxScore: 10 as const,
                        colorStatus: getColorStatus(0)
                      };
                    return (
                      <td key={category.skillCategoryId} className="px-5 py-4">
                        <SkillScoreEditor staffId={profile.staffId} skill={skill} session={session} />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showCategoryManager && (
        <SkillCategoryManagerModal categories={categories} onClose={() => setShowCategoryManager(false)} />
      )}
    </section>
  );
}

function SkillCategoryManagerModal({
  categories,
  onClose
}: {
  categories: SkillCategory[];
  onClose: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newSkillName, setNewSkillName] = useState("");
  const [status, setStatus] = useState<Record<string, SaveStatus>>({});

  useEffect(() => {
    setDrafts((current) => {
      const next = { ...current };
      categories.forEach((category) => {
        next[category.skillCategoryId] = next[category.skillCategoryId] ?? category.name;
      });
      return next;
    });
  }, [categories]);

  async function saveCategory(category: SkillCategory) {
    const nextName = (drafts[category.skillCategoryId] || "").trim();
    if (!nextName) return;

    setStatus((current) => ({ ...current, [category.skillCategoryId]: "saving" }));
    try {
      await saveSkillCategory({ ...category, name: nextName });
      setStatus((current) => ({ ...current, [category.skillCategoryId]: "saved" }));
    } catch {
      setStatus((current) => ({ ...current, [category.skillCategoryId]: "failed" }));
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    const name = newSkillName.trim();
    if (!name) return;

    setStatus((current) => ({ ...current, new: "saving" }));
    try {
      await saveSkillCategory({
        name,
        order: Math.max(0, ...categories.map((category) => category.order)) + 1,
        active: true
      });
      setNewSkillName("");
      setStatus((current) => ({ ...current, new: "saved" }));
    } catch {
      setStatus((current) => ({ ...current, new: "failed" }));
    }
  }

  async function removeCategory(category: SkillCategory) {
    setStatus((current) => ({ ...current, [category.skillCategoryId]: "saving" }));
    try {
      await deleteSkillCategory(category.skillCategoryId);
    } catch {
      setStatus((current) => ({ ...current, [category.skillCategoryId]: "failed" }));
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-3 sm:p-4">
      <div className="login-card glass-panel flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] p-0">
        <div className="shrink-0 border-b border-cream/10 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-gold/70">Skill Matrix Columns</p>
            <h3 className="mt-2 font-serif text-3xl font-semibold">Manage skills</h3>
            <p className="mt-2 max-w-xl text-sm text-cream/60">
              Rename, add, or remove the skill columns shown in the matrix. Changes save to Firestore and sync live.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-2xl border border-cream/10 px-4 py-2 text-sm text-cream/70 hover:bg-cream/10">
            Close
          </button>
          </div>
        </div>

        <div className="thin-scrollbar grid flex-1 gap-3 overflow-y-auto px-5 py-5 pr-4 sm:px-6">
          {categories.map((category) => (
            <div key={category.skillCategoryId} className="grid gap-3 rounded-2xl border border-cream/10 bg-black/20 p-3 md:grid-cols-[1fr_auto_auto]">
              <label className="block text-xs uppercase tracking-[0.18em] text-cream/45">
                Skill name
                <input
                  value={drafts[category.skillCategoryId] ?? category.name}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [category.skillCategoryId]: event.target.value
                    }))
                  }
                  className="luxury-input mt-2 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 text-sm normal-case tracking-normal text-cream outline-none focus:border-gold/50"
                />
              </label>
              <button
                type="button"
                onClick={() => saveCategory(category)}
                className="self-end rounded-2xl border border-gold/25 bg-gold/10 px-4 py-3 text-sm font-medium text-gold hover:bg-gold/20"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => removeCategory(category)}
                className="self-end rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200 hover:bg-red-500/20"
              >
                Remove
              </button>
              <p className="md:col-span-3 h-4 text-[10px] uppercase tracking-[0.18em] text-cream/45">
                {status[category.skillCategoryId] || " "}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={addCategory}
          className="sticky bottom-0 grid shrink-0 gap-3 border-t border-gold/20 bg-ink/95 px-5 pb-6 pt-5 shadow-[0_-18px_50px_rgba(0,0,0,0.45)] md:grid-cols-[1fr_auto] sm:px-6"
        >
          <input
            value={newSkillName}
            onChange={(event) => setNewSkillName(event.target.value)}
            placeholder="Add new skill, e.g. Ice Cream Maker"
            className="luxury-input rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 text-cream outline-none focus:border-gold/50"
          />
          <button className="flex items-center justify-center gap-2 rounded-2xl bg-gold px-5 py-3 font-semibold text-ink shadow-glow">
            <Plus className="h-4 w-4" />
            Add skill
          </button>
          <p className="h-4 text-[10px] uppercase tracking-[0.18em] text-cream/45 md:col-span-2">
            {status.new || " "}
          </p>
        </form>
      </div>
    </div>
  );
}

function SkillScoreEditor({
  staffId,
  skill,
  session
}: {
  staffId: string;
  skill: StaffSkill;
  session: ManagerSession;
}) {
  const [value, setValue] = useState(String(skill.score));
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const saveRun = useRef(0);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const numericValue = value === "" ? skill.score : Number(value);
  const colorStatus = getColorStatus(Number.isFinite(numericValue) ? numericValue : skill.score);

  useEffect(() => {
    setValue(String(skill.score));
  }, [skill.score]);

  useEffect(() => {
    return () => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);

  function clampScore(score: number) {
    if (!Number.isFinite(score)) return 0;
    return Math.max(0, Math.min(10, score));
  }

  async function saveScore(nextScore: number) {
    const runId = saveRun.current + 1;
    saveRun.current = runId;
    setSaveStatus("saving");

    try {
      await updateSkillScore(staffId, skill, nextScore, session);
      if (saveRun.current !== runId) return;
      setSaveStatus("saved");
      if (clearTimer.current) clearTimeout(clearTimer.current);
      clearTimer.current = setTimeout(() => setSaveStatus("idle"), 1400);
    } catch {
      if (saveRun.current !== runId) return;
      setSaveStatus("failed");
    }
  }

  function handleChange(rawValue: string) {
    if (rawValue.trim().startsWith("-")) {
      setValue("0");
      void saveScore(0);
      return;
    }

    if (rawValue === "") {
      setValue("");
      setSaveStatus("idle");
      return;
    }

    if (!/^\d*\.?\d*$/.test(rawValue)) return;

    const nextScore = clampScore(Number(rawValue));
    const nextValue = nextScore === Number(rawValue) ? rawValue : String(nextScore);
    setValue(nextValue);
    void saveScore(nextScore);
  }

  function handleBlur() {
    if (value === "") {
      setValue("0");
      void saveScore(0);
    }
  }

  return (
    <div className="flex min-w-28 flex-col items-center gap-1">
      <div className={`rounded-full border px-1 py-1 shadow-glow ${statusClasses(colorStatus)}`}>
        <input
          aria-label={`${skill.skillName} score`}
          inputMode="decimal"
          value={value}
          onBlur={handleBlur}
          onChange={(event) => handleChange(event.target.value)}
          className="w-16 bg-transparent text-center text-sm font-semibold outline-none"
        />
      </div>
      <span
        className={`h-4 text-[10px] uppercase tracking-[0.18em] ${
          saveStatus === "failed"
            ? "text-red-200"
            : saveStatus === "saving"
              ? "text-gold/80"
              : saveStatus === "saved"
                ? "text-emerald-100"
                : "text-transparent"
        }`}
      >
        {saveStatus === "idle" ? "saved" : saveStatus === "failed" ? "failed" : saveStatus}
      </span>
    </div>
  );
}

function PerformanceGraphs({
  selectedStaff,
  data,
  staffData
}: {
  selectedStaff: StaffProfile;
  data: StaffData;
  staffData: Record<string, StaffData>;
}) {
  const radarData = data.skills.map((skill) => {
    const teamSkills = Object.values(staffData).flatMap((bundle) => bundle.skills.filter((item) => item.skillId === skill.skillId));
    const teamAverage = teamSkills.length ? teamSkills.reduce((sum, item) => sum + item.score, 0) / teamSkills.length : skill.score;
    return { skill: skill.skillName, staff: skill.score, team: Number(teamAverage.toFixed(1)) };
  });
  const improvement = data.progress.length ? data.progress[data.progress.length - 1].score - data.progress[0].score : 0;

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="premium-card glass-panel rounded-[28px] p-5">
        <h3 className="font-serif text-2xl font-semibold">Radar Chart</h3>
        <p className="mt-1 text-sm text-cream/60">{selectedStaff.name} vs team average</p>
        <div className="mt-5 h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(244,234,216,0.18)" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: "#f4ead8", fontSize: 11 }} />
              <Radar dataKey="team" stroke="#7f6f5d" fill="#7f6f5d" fillOpacity={0.15} />
              <Radar dataKey="staff" stroke="#d8ae5e" fill="#d8ae5e" fillOpacity={0.35} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="premium-card glass-panel rounded-[28px] p-5">
        <h3 className="font-serif text-2xl font-semibold">Training Progress</h3>
        <p className="mt-1 text-sm text-cream/60">Target score: 8/10</p>
        <div className="mt-5 h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.progress}>
              <CartesianGrid stroke="rgba(244,234,216,0.1)" vertical={false} />
              <XAxis dataKey="weekLabel" tick={{ fill: "#f4ead8", fontSize: 12 }} />
              <YAxis domain={[0, 10]} tick={{ fill: "#f4ead8", fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="score" fill="#d8ae5e" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-2xl border border-emerald/30 bg-emerald/10 p-4 text-sm text-emerald-100">
          Improvement summary: {improvement >= 0 ? "+" : ""}
          {improvement.toFixed(1)} points across the current training window.
        </div>
      </section>
    </div>
  );
}

function PotentialReview({ staff, data }: { staff: StaffProfile; data: StaffData }) {
  const review = data.reviews[0];
  return (
    <section className="premium-card glass-panel rounded-[28px] p-6">
      <h3 className="font-serif text-3xl font-semibold">{staff.name} Potential Review</h3>
      <p className="mt-2 text-cream/60">{review?.coachingFocus || staff.currentFocusArea}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <ReviewBox title="Strengths" items={review?.strengths || ["Guest communication", staff.primarySideJob]} />
        <ReviewBox title="Weaknesses" items={review?.weaknesses || ["Floor awareness"]} />
        <ReviewBox title="Next Steps" items={review?.nextSteps || ["Observe peak service rhythm", "Review weekly score movement"]} />
      </div>
    </section>
  );
}

function ReviewBox({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-3xl border border-cream/10 bg-black/25 p-5">
      <p className="text-xs uppercase tracking-[0.2em] text-gold/70">{title}</p>
      <ul className="mt-4 grid gap-3 text-sm text-cream/70">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SideJobs({ staff }: { staff: StaffProfile[] }) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {staff.map((profile) => (
        <div key={profile.staffId} className="premium-card glass-panel rounded-[28px] p-5">
          <h3 className="font-serif text-2xl font-semibold">{profile.name}</h3>
          <p className="mt-1 text-sm text-gold">{profile.primarySideJob}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {profile.sideJobs.map((job) => (
              <Pill key={job}>{job}</Pill>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function HourlyPlanner({ staff, data, session }: { staff: StaffProfile; data: StaffData; session: ManagerSession }) {
  const [editing, setEditing] = useState<Partial<HourlyTask>>({ time: "8:30 PM", taskTitle: "" });

  async function moveTask(task: HourlyTask, direction: -1 | 1) {
    const index = data.tasks.findIndex((item) => item.taskId === task.taskId);
    const next = [...data.tasks];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    await reorderHourlyTasks(staff.staffId, next);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <aside className="premium-card glass-panel h-fit rounded-[28px] p-5">
        <h3 className="font-serif text-2xl font-semibold">{staff.name}</h3>
        <p className="mt-1 text-sm text-cream/60">{staff.role}</p>
        <div className="mt-5 rounded-2xl border border-gold/20 bg-gold/10 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-gold/70">Current Focus</p>
          <p className="mt-2 text-sm leading-6 text-cream/75">{staff.currentFocusArea}</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {staff.sideJobs.map((job) => (
            <Pill key={job}>{job}</Pill>
          ))}
        </div>
      </aside>

      <section className="premium-card glass-panel overflow-hidden rounded-[28px]">
        <div className="border-b border-cream/10 p-5">
          <h3 className="font-serif text-2xl font-semibold">Hourly Shift Planner</h3>
          <p className="mt-1 text-sm text-cream/60">Tasks from 12 PM to 11 PM, including custom reminders like 8:30 PM.</p>
        </div>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            await saveHourlyTask(staff.staffId, editing, session);
            setEditing({ time: "8:30 PM", taskTitle: "" });
          }}
          className="grid gap-3 border-b border-cream/10 p-5 md:grid-cols-[130px_1fr_120px_110px]"
        >
          <input
            value={editing.time || ""}
            onChange={(event) => setEditing((current) => ({ ...current, time: event.target.value }))}
            className="rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
            placeholder="8:30 PM"
          />
          <input
            value={editing.taskTitle || ""}
            onChange={(event) => setEditing((current) => ({ ...current, taskTitle: event.target.value }))}
            className="rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
            placeholder="Task title"
          />
          <label className="flex items-center justify-center gap-2 rounded-2xl border border-cream/10 bg-black/20 px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={Boolean(editing.important)}
              onChange={(event) => setEditing((current) => ({ ...current, important: event.target.checked }))}
            />
            Important
          </label>
          <button className="flex items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-ink">
            <Plus className="h-4 w-4" />
            Save
          </button>
        </form>
        <div className="thin-scrollbar overflow-x-auto">
          <table className="premium-table w-full min-w-[800px] text-sm">
            <thead className="bg-black/30 text-left text-xs uppercase tracking-[0.16em] text-cream/50">
              <tr>
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Time</th>
                <th className="px-5 py-4">Task</th>
                <th className="px-5 py-4">Done</th>
                <th className="px-5 py-4">Important</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.tasks.map((task) => (
                <tr key={task.taskId} className="border-t border-cream/10">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <GripVertical className="h-4 w-4 text-cream/40" />
                      <button onClick={() => moveTask(task, -1)} className="rounded-lg px-2 py-1 hover:bg-cream/10" type="button">
                        Up
                      </button>
                      <button onClick={() => moveTask(task, 1)} className="rounded-lg px-2 py-1 hover:bg-cream/10" type="button">
                        Down
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gold">{task.time}</td>
                  <td className="px-5 py-4">
                    <p className="font-medium">{task.taskTitle}</p>
                    {task.note && <p className="text-xs text-cream/50">{task.note}</p>}
                  </td>
                  <td className="px-5 py-4">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={(event) => saveHourlyTask(staff.staffId, { ...task, completed: event.target.checked }, session)}
                    />
                  </td>
                  <td className="px-5 py-4">{task.important ? <Pill>Important</Pill> : <span className="text-cream/30">-</span>}</td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditing(task)} className="rounded-xl border border-cream/10 p-2 hover:bg-cream/10">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => deleteHourlyTask(staff.staffId, task.taskId)} className="rounded-xl border border-red-500/20 p-2 text-red-200 hover:bg-red-500/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function CoachingNotes({ staff, data, session }: { staff: StaffProfile; data: StaffData; session: ManagerSession }) {
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("Service Performance");
  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!note.trim()) return;
          await addCoachingNote(staff.staffId, note, category, session);
          setNote("");
        }}
        className="premium-card glass-panel h-fit rounded-[28px] p-5"
      >
        <h3 className="font-serif text-2xl font-semibold">New Coaching Note</h3>
        <input
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="mt-5 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
        />
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-3 min-h-40 w-full rounded-2xl border border-cream/10 bg-black/30 px-4 py-3 outline-none focus:border-gold/50"
          placeholder={`Coaching note for ${staff.name}`}
        />
        <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-ink">
          <Plus className="h-4 w-4" />
          Add Note
        </button>
      </form>

      <section className="grid gap-3">
        {data.notes.map((item) => (
          <article key={item.noteId} className="premium-card glass-panel rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <Pill>{item.category}</Pill>
              <p className="text-xs text-cream/50">{item.createdByManagerName}</p>
            </div>
            <p className="mt-4 leading-7 text-cream/75">{item.note}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function Reports({
  summary,
  staff,
  staffData
}: {
  summary: { totalStaff: number; activeTrainees: number; averageSkillScore: number; pendingCoachingNotes: number };
  staff: StaffProfile[];
  staffData: Record<string, StaffData>;
}) {
  const chartData = staff.map((profile) => ({
    name: profile.name,
    score: Number(averageScore((staffData[profile.staffId] || emptyStaffData).skills).toFixed(1))
  }));

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <section className="premium-card glass-panel rounded-[28px] p-5">
        <h3 className="font-serif text-2xl font-semibold">Reports & Insights</h3>
        <div className="mt-6 h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid stroke="rgba(244,234,216,0.1)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#f4ead8", fontSize: 12 }} />
              <YAxis domain={[0, 10]} tick={{ fill: "#f4ead8", fontSize: 12 }} />
              <Tooltip />
              <Area dataKey="score" stroke="#d8ae5e" fill="#d8ae5e" fillOpacity={0.22} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <aside className="premium-card glass-panel rounded-[28px] p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-gold/70">June 2026</p>
        <h3 className="mt-2 font-serif text-3xl font-semibold">Outlet Snapshot</h3>
        <div className="mt-6 grid gap-3 text-sm">
          <ReportLine label="Total staff" value={summary.totalStaff} />
          <ReportLine label="Active trainees" value={summary.activeTrainees} />
          <ReportLine label="Average score" value={`${summary.averageSkillScore}%`} />
          <ReportLine label="Pending coaching" value={summary.pendingCoachingNotes} />
        </div>
      </aside>
    </div>
  );
}

function SettingsPanel({ session }: { session: ManagerSession }) {
  return (
    <section className="premium-card glass-panel rounded-[28px] p-6">
      <h3 className="font-serif text-3xl font-semibold">Settings</h3>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-cream/10 bg-black/25 p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-gold/70">Manager Session</p>
          <p className="mt-3 text-cream">{session.managerName}</p>
          <p className="mt-1 text-sm text-cream/50">{session.managerId}</p>
        </div>
        <div className="rounded-3xl border border-cream/10 bg-black/25 p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-gold/70">Database</p>
          <p className="mt-3 text-cream">Firestore realtime sync enabled</p>
          <p className="mt-1 text-sm text-cream/50">outlets/bugis-junction</p>
        </div>
      </div>
    </section>
  );
}

function ScoreBar({ skill }: { skill: StaffSkill }) {
  return (
    <div className="min-w-28">
      <div className="flex items-center justify-between text-xs">
        <span className="text-cream/60">{skill.score}/10</span>
        <span className={skill.colorStatus === "red" ? "text-red-200" : skill.colorStatus === "yellow" ? "text-gold" : "text-emerald-100"}>
          {skill.colorStatus}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream/10">
        <div
          className={`h-full rounded-full ${
            skill.colorStatus === "red" ? "bg-red-500" : skill.colorStatus === "yellow" ? "bg-gold" : "bg-emerald"
          }`}
          style={{ width: formatPercent(skill.score) }}
        />
      </div>
    </div>
  );
}

function Pill({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs text-gold">{children}</span>;
}

function ReportLine({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-cream/10 bg-black/20 px-4 py-3">
      <span className="text-cream/60">{label}</span>
      <span className="font-semibold text-gold">{value}</span>
    </div>
  );
}
