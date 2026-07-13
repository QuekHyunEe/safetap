export const TRUST_LIMITS = {
  MIN: 0,
  MAX: 100,
  START: 100,
};

export const REWARD_VALUES = {
  VERIFIED_CHECK_IN: 10,
  REJECTED_CHECK_IN_PENALTY: -5,
  TRUST_INCREMENT_ON_SUCCESS: 1,
  TRUST_DECREMENT_ON_FAILURE: 5,
  ABUSE_COOLDOWN_SECONDS: 10,
};

/**
 * Calculates updated child stats (points, trust, streak) based on action results.
 */
export function calculateNewStats(
  currentPoints: number,
  currentTrust: number,
  currentStreak: number,
  action: 'checkin_success' | 'checkin_failure' | 'task_success' | 'habit_success',
  taskPoints: number = 0,
  habitPoints: number = 0
) {
  let nextPoints = currentPoints;
  let nextTrust = currentTrust;
  let nextStreak = currentStreak;

  switch (action) {
    case 'checkin_success':
      nextPoints += REWARD_VALUES.VERIFIED_CHECK_IN;
      nextTrust = Math.min(TRUST_LIMITS.MAX, nextTrust + REWARD_VALUES.TRUST_INCREMENT_ON_SUCCESS);
      nextStreak += 1;
      break;

    case 'checkin_failure':
      nextTrust = Math.max(TRUST_LIMITS.MIN, nextTrust - REWARD_VALUES.TRUST_DECREMENT_ON_FAILURE);
      nextStreak = 0; // reset streak on failure
      break;

    case 'task_success':
      nextPoints += taskPoints;
      nextTrust = Math.min(TRUST_LIMITS.MAX, nextTrust + 1);
      break;

    case 'habit_success':
      nextPoints += habitPoints;
      break;
  }

  return {
    points: nextPoints,
    trustScore: nextTrust,
    streakCount: nextStreak,
  };
}
