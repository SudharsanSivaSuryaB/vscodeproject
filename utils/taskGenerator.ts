// taskGenerator.ts - Generates the daily ordered mission queue for Celestial Order
// XP formula: 1 minute = 0.5 XP (rounded)

export type TaskCategory = "Study" | "Exercise" | "Personal Growth" | "Productivity";
export type TaskStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  xpReward: number;         // Derived: Math.round(durationMinutes * 0.5)
  durationMinutes: number;  // How long the user has once they accept
  deadline: number;         // ms — 24h accept window; updated on accept to acceptedAt + duration
  createdAt: number;
  status: TaskStatus;
  acceptedAt?: number;
  completedAt?: number;
}

// Ordered queue of all 4 daily missions
export interface DailyQueue {
  tasks: DailyTask[];
  currentIndex: number; // which task is currently PENDING/ACTIVE
}

// XP formula: 1 minute = 0.5 XP
export const XP_PER_MINUTE = 0.5;
export function calcXP(durationMinutes: number): number {
  return Math.max(1, Math.round(durationMinutes * XP_PER_MINUTE));
}

// Fixed order: one mission per category per day
const QUEUE_ORDER: TaskCategory[] = ["Study", "Exercise", "Personal Growth", "Productivity"];

// Task templates — each includes durationMinutes so the countdown is accurate
const TASK_TEMPLATES: Record<TaskCategory, Array<{ title: string; description: string; durationMinutes: number }>> = {
  Study: [
    {
      title: "Deep Learning Session",
      description: "You have 90 minutes. Pick one topic you want to master. Phone on silent, zero distractions. Go deep.",
      durationMinutes: 90,
    },
    {
      title: "Read 30 Pages",
      description: "You have 45 minutes. Open that book and commit to 30 solid pages. Read without skimming.",
      durationMinutes: 45,
    },
    {
      title: "Teach What You Know",
      description: "You have 45 minutes. Write a clear, structured summary of something you recently learned. Teaching cements understanding.",
      durationMinutes: 45,
    },
    {
      title: "Online Course Module",
      description: "You have 60 minutes. Complete at least one full module of an online course in your chosen field.",
      durationMinutes: 60,
    },
    {
      title: "Practice Problem Sets",
      description: "You have 60 minutes. Work through 10 challenging problems in your area of study. Embrace the difficulty.",
      durationMinutes: 60,
    },
    {
      title: "Language Practice",
      description: "You have 45 minutes. Practice a language you're learning. Speak out loud. Struggle out loud.",
      durationMinutes: 45,
    },
    {
      title: "Research Deep Dive",
      description: "You have 60 minutes. Pick one topic and research it thoroughly. Take structured, detailed notes.",
      durationMinutes: 60,
    },
  ],
  Exercise: [
    {
      title: "30-Minute Run",
      description: "You have 30 minutes. Lace up and hit the pavement or treadmill. Maintain a consistent pace the whole way.",
      durationMinutes: 30,
    },
    {
      title: "Full-Body Strength Training",
      description: "You have 45 minutes. Squats, push-ups, rows, and core work — 3 sets each. No skipping.",
      durationMinutes: 45,
    },
    {
      title: "Cold Shower Challenge",
      description: "You have 15 minutes. Shower ends with 3 solid minutes of cold water. Build mental toughness one degree at a time.",
      durationMinutes: 15,
    },
    {
      title: "HIIT Circuit",
      description: "You have 20 minutes. High-intensity interval training at 85% max effort during every work period.",
      durationMinutes: 20,
    },
    {
      title: "Endurance Walk",
      description: "You have 2 hours. Walk 10,000 steps. Take stairs, walk during calls, and move with intention all day.",
      durationMinutes: 120,
    },
    {
      title: "Yoga & Mobility",
      description: "You have 40 minutes. Complete a yoga or mobility session focused on your most neglected areas.",
      durationMinutes: 40,
    },
    {
      title: "Swim Session",
      description: "You have 30 minutes. Hit the pool and swim continuously. Focus on breathing rhythm and form.",
      durationMinutes: 30,
    },
  ],
  "Personal Growth": [
    {
      title: "Journaling Session",
      description: "You have 30 minutes. Write 3 full pages. Reflect on your goals, fears, and wins from this week.",
      durationMinutes: 30,
    },
    {
      title: "Meditation Practice",
      description: "You have 20 minutes. Sit in silence. Observe your thoughts without judgment. Don't check your phone.",
      durationMinutes: 20,
    },
    {
      title: "Gratitude & Vision",
      description: "You have 30 minutes. Write 10 specific things you're grateful for, then visualize your ideal life in 5 years.",
      durationMinutes: 30,
    },
    {
      title: "Habit Elimination Day",
      description: "You have 8 hours. Identify one bad habit and consciously avoid it all day. Log every urge you overcome.",
      durationMinutes: 480,
    },
    {
      title: "Connect With Someone",
      description: "You have 30 minutes. Have a meaningful, in-depth conversation with someone important in your life.",
      durationMinutes: 30,
    },
    {
      title: "Face a Small Fear",
      description: "You have 60 minutes. Do one thing that makes you uncomfortable. Growth lives outside the comfort zone.",
      durationMinutes: 60,
    },
    {
      title: "Digital Detox",
      description: "You have 60 minutes. No social media, no news, no streaming. Be fully present with your own thoughts.",
      durationMinutes: 60,
    },
  ],
  Productivity: [
    {
      title: "Power Planning Session",
      description: "You have 30 minutes. Map out your next 7 days. Time-block every important task and priority.",
      durationMinutes: 30,
    },
    {
      title: "Inbox Zero",
      description: "You have 60 minutes. Clear your inbox completely. Respond, archive, or delete every message.",
      durationMinutes: 60,
    },
    {
      title: "Deep Work Block",
      description: "You have 2 hours. Work on your most important project with zero interruptions. Full focus mode.",
      durationMinutes: 120,
    },
    {
      title: "Declutter Your Space",
      description: "You have 45 minutes. Organize your workspace from top to bottom. A clear space creates a clear mind.",
      durationMinutes: 45,
    },
    {
      title: "Automate One Task",
      description: "You have 60 minutes. Identify a recurring task and build a system or template to handle it faster.",
      durationMinutes: 60,
    },
    {
      title: "Review & Realign",
      description: "You have 30 minutes. Review your goals and current projects. Cut what doesn't matter. Refocus on what does.",
      durationMinutes: 30,
    },
    {
      title: "Learn a New Tool",
      description: "You have 60 minutes. Learn a tool, app, or system that will make you noticeably more efficient.",
      durationMinutes: 60,
    },
  ],
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Format duration for display: 15 → "15 min", 120 → "2 hrs", 480 → "8 hrs"
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = minutes / 60;
  return hrs === Math.floor(hrs)
    ? `${Math.floor(hrs)} hr${hrs > 1 ? "s" : ""}`
    : `${hrs.toFixed(1)} hrs`;
}

// Generate the daily ordered queue (one task per category, fixed order)
export function generateDailyQueue(): DailyQueue {
  const now = Date.now();
  const tasks: DailyTask[] = QUEUE_ORDER.map((category) => {
    const template = randomFrom(TASK_TEMPLATES[category]);
    return {
      id: generateId(),
      title: template.title,
      description: template.description,
      category,
      xpReward: calcXP(template.durationMinutes),
      durationMinutes: template.durationMinutes,
      deadline: now + 24 * 60 * 60 * 1000, // 24h accept window
      createdAt: now,
      status: "PENDING",
    };
  });
  return { tasks, currentIndex: 0 };
}

// Get today's date string (YYYY-MM-DD)
export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
