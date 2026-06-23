export interface MatchingProfile {
  id: string;
  userId: string;
  fullName: string;
  bio: string | null;
  age: number | null;
  gender: string | null;
  country: string | null;
  city: string | null;
  travelStyle: string | null;
  budgetRange: string | null;
  profilePicture: string | null;
  interests: {
    interest: {
      name: string;
    };
  }[];
}

export function calculateCompatibility(
  u1: MatchingProfile,
  u2: MatchingProfile,
  tripContext?: { startDate: Date; endDate: Date; destination: string; budget: number }
) {
  let score = 0;
  const reasons: string[] = [];

  // 1. Shared Interests (Max 30 points)
  const interests1 = new Set(u1.interests.map((i) => i.interest.name.toLowerCase()));
  const interests2 = new Set(u2.interests.map((i) => i.interest.name.toLowerCase()));
  const sharedInterests = [...interests1].filter((name) => interests2.has(name));

  if (sharedInterests.length > 0) {
    const interestScore = Math.min(30, sharedInterests.length * 10);
    score += interestScore;
    const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    reasons.push(
      `You both share interest in: ${sharedInterests.map(capitalize).join(", ")}.`
    );
  } else {
    reasons.push("You don't have any shared travel interests listed yet.");
  }

  // 2. Budget Range Compatibility (Max 25 points)
  const b1 = u1.budgetRange || "Medium";
  const b2 = u2.budgetRange || "Medium";

  if (b1 === b2) {
    score += 25;
    reasons.push(`You both prefer a ${b1} budget range.`);
  } else if (
    (b1 === "Low" && b2 === "Medium") ||
    (b1 === "Medium" && b2 === "Low") ||
    (b1 === "Medium" && b2 === "High") ||
    (b1 === "High" && b2 === "Medium")
  ) {
    score += 12;
    reasons.push(`Your budgets are adjacent (${b1} vs ${b2}), which is mostly compatible.`);
  } else {
    reasons.push(`Your budget preferences differ significantly (${b1} vs ${b2}).`);
  }

  // 3. Travel Style Compatibility (Max 25 points)
  const s1 = u1.travelStyle || "Backpacking";
  const s2 = u2.travelStyle || "Backpacking";

  if (s1.toLowerCase() === s2.toLowerCase()) {
    score += 25;
    reasons.push(`You both love the "${s1}" style of traveling.`);
  } else {
    reasons.push(`You prefer "${s1}" travel while they prefer "${s2}".`);
  }

  // 4. Location Match / Distance context (Max 20 points)
  const country1 = u1.country?.trim().toLowerCase();
  const country2 = u2.country?.trim().toLowerCase();
  const city1 = u1.city?.trim().toLowerCase();
  const city2 = u2.city?.trim().toLowerCase();

  if (country1 && country2 && country1 === country2) {
    if (city1 && city2 && city1 === city2) {
      score += 20;
      reasons.push(`You are both located in the same city: ${u1.city}, ${u1.country}.`);
    } else {
      score += 12;
      reasons.push(`You are both based in ${u1.country}, making it easier to coordinate.`);
    }
  }

  // 5. Trip Context Dates & Destination Overlap (Adjust matching dynamically if a trip is active)
  if (tripContext) {
    // If analyzing in the context of an organizer's trip, let's see if the budgets are close to the trip budget
    const tripBudget = tripContext.budget;
    const userMaxBudgetVal = u2.budgetRange === "High" ? 50000 : u2.budgetRange === "Medium" ? 20000 : 8000;
    if (tripBudget <= userMaxBudgetVal) {
      score = Math.min(100, score + 10);
      reasons.push(`The trip budget (₹${tripBudget}) aligns well with their ${u2.budgetRange} budget.`);
    }
  }

  // Bound score between 0 and 100
  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  
  return {
    score: finalScore,
    reasons,
  };
}
