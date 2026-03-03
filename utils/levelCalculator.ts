// levelCalculator.ts - XP and level progression system
// Level formula: level = floor(sqrt(totalXP / 100))

// Calculate level from total XP
export function calculateLevel(totalXP: number): number {
  return Math.floor(Math.sqrt(Math.max(0, totalXP) / 100));
}

// Calculate XP needed to reach a specific level
export function xpForLevel(level: number): number {
  return level * level * 100;
}

// Calculate XP progress within current level (0-1)
export function levelProgress(totalXP: number): number {
  const currentLevel = calculateLevel(totalXP);
  const currentLevelXP = xpForLevel(currentLevel);
  const nextLevelXP = xpForLevel(currentLevel + 1);
  const range = nextLevelXP - currentLevelXP;
  const progress = totalXP - currentLevelXP;
  return Math.min(1, progress / range);
}

// XP needed to reach next level from current total
export function xpToNextLevel(totalXP: number): number {
  const currentLevel = calculateLevel(totalXP);
  const nextLevelXP = xpForLevel(currentLevel + 1);
  return Math.max(0, nextLevelXP - totalXP);
}

// Deduction for failing a task
export const XP_DEDUCTION = 20;

// Level title based on level number
export function getLevelTitle(level: number): string {
  if (level === 0) return "Newcomer";
  if (level === 1) return "Initiate";
  if (level === 2) return "Apprentice";
  if (level === 3) return "Practitioner";
  if (level === 4) return "Specialist";
  if (level === 5) return "Expert";
  if (level === 6) return "Master";
  if (level === 7) return "Elite";
  if (level === 8) return "Legend";
  if (level >= 9) return "Champion";
  return "Unknown";
}
