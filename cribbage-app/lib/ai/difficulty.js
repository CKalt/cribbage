// Difficulty profiles for AI behavior

export const DIFFICULTY_PROFILES = {
  normal: {
    name: 'Normal',
    description: 'Classic AI opponent',
    discardStrategy: 'heuristic',
    peggingStrategy: 'heuristic',
    countingErrorRate: 0.10,
    countingErrorRange: 2,
  },
  expert: {
    name: 'Expert',
    description: 'Stronger AI that evaluates every possible cut card',
    discardStrategy: 'expected-value',
    peggingStrategy: 'expert',
    countingErrorRate: 0.0,
    countingErrorRange: 0,
    // Occasional overcount bluff — keeps muggins relevant without being a handicap
    overcountRate: 0.04,
    overcountRange: 2,
  },
};

// A successful challenge ends deliberate counting mistakes until the next game.
export function computerClaim(score, profile, computerCaught, random) {
  if (computerCaught || score === 0) return score;
  if (profile.overcountRate && random() < profile.overcountRate) {
    return score + Math.ceil(random() * profile.overcountRange);
  }
  if (random() < profile.countingErrorRate) {
    const delta = random() < 0.5 ? -profile.countingErrorRange : profile.countingErrorRange;
    return Math.max(0, score + delta);
  }
  return score;
}
