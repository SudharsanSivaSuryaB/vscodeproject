// taskGenerator.ts - Generates daily discipline tasks for users
// Each task has a category, title, description, XP reward, duration, and 24h accept-window deadline

export type TaskCategory = "Study" | "Exercise" | "Personal Growth" | "Productivity";
export type TaskStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  xpReward: number;
  durationMinutes: number; // How long the user has to COMPLETE the task once accepted
  deadline: number;        // Unix timestamp (ms) — 24h accept window; updated on accept to acceptedAt + duration
  createdAt: number;
  status: TaskStatus;
  acceptedAt?: number;
  completedAt?: number;
}

// XP rewards per category
export const CATEGORY_XP: Record<TaskCategory, number> = {
  Study: 100,
  Exercise: 80,
  "Personal Growth": 70,
  Productivity: 60,
};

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

// Generate a unique ID without uuid package
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// Pick a random item from an array
function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Determine today's category based on the day of the week for variety
function getDayCategory(): TaskCategory {
  const categories: TaskCategory[] = ["Study", "Exercise", "Personal Growth", "Productivity"];
  const dayOfWeek = new Date().getDay();
  const baseIndex = dayOfWeek % categories.length;
  const offset = Math.floor(Math.random() * 2);
  return categories[(baseIndex + offset) % categories.length];
}

// Format duration for display: e.g. 90 → "90 min", 120 → "2 hrs", 480 → "8 hrs"
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = minutes / 60;
  return hrs === Math.floor(hrs) ? `${Math.floor(hrs)} hr${hrs > 1 ? "s" : ""}` : `${hrs.toFixed(1)} hrs`;
}

// Generate a fresh daily task.
// The deadline is the 24-hour accept window. Once accepted, AppContext recalculates
// deadline = acceptedAt + durationMinutes * 60 * 1000.
export function generateTask(): DailyTask {
  const category = getDayCategory();
  const templates = TASK_TEMPLATES[category];
  const template = randomFrom(templates);
  const now = Date.now();

  return {
    id: generateId(),
    title: template.title,
    description: template.description,
    category,
    xpReward: CATEGORY_XP[category],
    durationMinutes: template.durationMinutes,
    deadline: now + 24 * 60 * 60 * 1000, // 24h accept window
    createdAt: now,
    status: "PENDING",
  };
}

// Get today's date string (YYYY-MM-DD)
export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
