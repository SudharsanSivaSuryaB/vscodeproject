// taskGenerator.ts - Generates daily discipline tasks for users
// Each task has a category, title, description, XP reward, and 24h deadline

export type TaskCategory = "Study" | "Exercise" | "Personal Growth" | "Productivity";
export type TaskStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  xpReward: number;
  deadline: number; // Unix timestamp (ms)
  createdAt: number; // Unix timestamp (ms)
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

// Task templates per category
const TASK_TEMPLATES: Record<TaskCategory, Array<{ title: string; description: string }>> = {
  Study: [
    {
      title: "Deep Learning Session",
      description: "Spend 90 minutes focused on a topic you want to master. No distractions. Phone on silent.",
    },
    {
      title: "Read 30 Pages",
      description: "Pick up that book you've been meaning to read. Commit to 30 solid pages today.",
    },
    {
      title: "Teach What You Know",
      description: "Write a summary of something you recently learned. Teaching cements understanding.",
    },
    {
      title: "Online Course Module",
      description: "Complete at least one full module of an online course in your chosen field.",
    },
    {
      title: "Practice Problem Sets",
      description: "Work through 10 challenging problems in your area of study. Embrace the difficulty.",
    },
    {
      title: "Language Practice",
      description: "Spend 45 minutes practicing a language you're learning. Speak out loud.",
    },
    {
      title: "Research Deep Dive",
      description: "Pick one topic and research it thoroughly for 60 minutes. Take structured notes.",
    },
  ],
  Exercise: [
    {
      title: "30-Minute Run",
      description: "Lace up and hit the pavement or treadmill. Maintain a consistent pace for 30 full minutes.",
    },
    {
      title: "Full-Body Strength Training",
      description: "Complete a full-body workout: squats, push-ups, rows, and core work. 3 sets each.",
    },
    {
      title: "Cold Shower Challenge",
      description: "Start your day with a 3-minute cold shower. Build mental toughness one degree at a time.",
    },
    {
      title: "HIIT Circuit",
      description: "20 minutes of high-intensity interval training. Push to 85% max effort during work periods.",
    },
    {
      title: "10,000 Steps",
      description: "Walk 10,000 steps today. Take the stairs, walk during calls, and move intentionally.",
    },
    {
      title: "Yoga & Mobility",
      description: "Complete a 40-minute yoga or mobility session. Focus on areas you've been neglecting.",
    },
    {
      title: "Swim Session",
      description: "Hit the pool for 30 minutes of continuous swimming. Focus on breathing and form.",
    },
  ],
  "Personal Growth": [
    {
      title: "Journaling Session",
      description: "Write 3 full pages in your journal. Reflect on your goals, fears, and wins this week.",
    },
    {
      title: "Meditation Practice",
      description: "Sit in silence for 20 minutes. Observe your thoughts without judgment.",
    },
    {
      title: "Gratitude & Vision",
      description: "Write 10 specific things you're grateful for and visualize your ideal life in 5 years.",
    },
    {
      title: "Eliminate One Bad Habit",
      description: "Identify and consciously avoid one bad habit for the entire day. Track your success.",
    },
    {
      title: "Connect With Someone",
      description: "Have a meaningful, in-depth conversation with someone important in your life.",
    },
    {
      title: "Face a Small Fear",
      description: "Do one thing today that makes you uncomfortable. Growth lives outside the comfort zone.",
    },
    {
      title: "Digital Detox Hour",
      description: "Go 60 minutes with no social media, no news, no streaming. Be with your thoughts.",
    },
  ],
  Productivity: [
    {
      title: "Power Planning Session",
      description: "Map out your next 7 days in detail. Block time for every important task and priority.",
    },
    {
      title: "Inbox Zero",
      description: "Clear your inbox completely. Respond, archive, or delete every message. Start fresh.",
    },
    {
      title: "Deep Work Block",
      description: "Work on your most important project for 2 hours without any interruptions.",
    },
    {
      title: "Declutter Your Space",
      description: "Spend 45 minutes organizing your workspace. An ordered environment creates a clear mind.",
    },
    {
      title: "Automate One Task",
      description: "Identify a recurring task and build a system or template to handle it faster.",
    },
    {
      title: "Review & Realign",
      description: "Review your goals and current projects. Remove what doesn't matter. Refocus on what does.",
    },
    {
      title: "Learn a New Tool",
      description: "Spend 60 minutes learning a tool, app, or system that will make you more efficient.",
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
  // Cycle through categories, but add some randomness
  const baseIndex = dayOfWeek % categories.length;
  const offset = Math.floor(Math.random() * 2);
  return categories[(baseIndex + offset) % categories.length];
}

// Generate a fresh daily task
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
    deadline: now + 24 * 60 * 60 * 1000, // 24 hours from now
    createdAt: now,
    status: "PENDING",
  };
}

// Get today's date string (YYYY-MM-DD) for keying daily tasks
export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
