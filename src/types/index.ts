export type CheckInType = 'home' | 'school' | 'way' | 'late' | 'checkin' | 'sos';
export type SafeZoneStatus = 'verified' | 'needs_review' | 'none';
export type ActiveTab = 'home' | 'habits' | 'rewards' | 'parent';
export type ZoneType = 'inside' | 'outside';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  date: string;
  status: string;
  pointsGained: number;
  type: CheckInType;
  safeZoneCheck: SafeZoneStatus;
}

export interface Reward {
  id: string;
  title: string;
  pointsCost: number;
  description: string;
  icon: string;
  redeemedCount: number;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockCriteria: string;
}

export interface HabitDay {
  name: string; // 'Mon', 'Tue', etc.
  completed: boolean;
  dateLabel: string;
}

export interface AppState {
  childName: string;
  points: number;
  streak: number;
  latestStatus: string;
  lastCheckInTime: string;
  logs: ActivityLogEntry[];
  rewards: Reward[];
  badges: Badge[];
  habits: HabitDay[];
  isSosTriggered: boolean;
  missedCheckInAlert: boolean;
  currentTab: ActiveTab;
  simulatedZone: ZoneType;
}
