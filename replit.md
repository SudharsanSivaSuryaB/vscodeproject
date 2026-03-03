# Empower Degree

A daily discipline mobile app built with Expo and TypeScript.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native
- **State**: React Context (`context/AppContext.tsx`)
- **Persistence**: AsyncStorage (profile/tasks) + SecureStore (lock state)
- **Font**: Poppins (Google Fonts)

## Features

1. **Daily Task System** - Auto-generated tasks across Study, Exercise, Personal Growth, Productivity categories with 24h deadline, Accept/Reject, and countdown timer
2. **Lock Mode** - 2-hour lock triggered on rejection/failure, persists across restarts via SecureStore, extends 10min when backgrounded
3. **XP & Leveling** - `level = floor(sqrt(totalXP / 100))`, streak tracking, XP deduction on failure
4. **3-Tab Navigation** - Today (home), Progress (stats), Profile (user)
5. **Lock Screen** - Full-screen override with only emergency call/mail allowed

## Project Structure

```
app/
  _layout.tsx          # Root layout with Poppins font, AppProvider, Stack nav
  lock.tsx             # Lock mode screen (no back navigation)
  (tabs)/
    _layout.tsx        # Tab layout (NativeTabs on iOS 26+, classic otherwise)
    index.tsx          # Today/Home screen
    progress.tsx       # Progress/Stats screen
    profile.tsx        # Profile screen

components/
  TaskCard.tsx         # Animated glassmorphism task card
  CountdownTimer.tsx   # Countdown with blinking colon
  XPBar.tsx            # Animated XP progress bar
  StatCard.tsx         # Stat display card

context/
  AppContext.tsx        # Central state - profile, task, lock state

utils/
  taskGenerator.ts     # Task templates and generation logic
  levelCalculator.ts   # XP/level formulas
  storage.ts           # AsyncStorage + SecureStore wrappers
```

## Theme

Dark neon theme: background `#080810`, accent cyan `#00D4FF`, accent purple `#7C5FF5`

## Workflows

- **Start Backend**: `npm run server:dev` (Express on port 5000)
- **Start Frontend**: `npm run expo:dev` (Expo on port 8081)
