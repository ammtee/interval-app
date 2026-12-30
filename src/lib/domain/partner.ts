import type { Who } from "./home";
import type { SeasonProgress } from "./progress";
import type { Wants } from "./title";

export type Pronoun = "she" | "he" | "they";

/** What this person calls the other one. Each person chooses their own. */
export type Partner = { label: string; pronoun: Pronoun };

const words = {
  she: { subject: "She", object: "her", whose: "her", sees: "sees", is: "She’s", wants: "wants", hasNot: "hasn’t" },
  he: { subject: "He", object: "him", whose: "his", sees: "sees", is: "He’s", wants: "wants", hasNot: "hasn’t" },
  they: { subject: "They", object: "them", whose: "their", sees: "see", is: "They’re", wants: "want", hasNot: "haven’t" },
};

/** The words that change with the person, such as "her" in "Send it to her". */
export function partnerWords(partner: Partner) {
  return words[partner.pronoun];
}

/** Who wants a title, in one sentence. */
export function wantSentence(wants: Wants, partner: Partner): string {
  const { subject, wants: verb } = words[partner.pronoun];
  if (wants.you !== null && wants.partner !== null) return "You both want this";
  if (wants.partner !== null) return `${subject} ${verb} this`;
  if (wants.you !== null) return "You want this";
  return "Nobody wants this yet";
}

/** Where the two of you are in a season, in one sentence. */
export function progressSentence(
  { you, partner: other }: SeasonProgress,
  episodes: number,
  partner: Partner,
  /** False until the other person has joined the list. */
  joined: boolean,
): string {
  if (!joined && you > 0) return you >= episodes ? "You finished it" : `You’re at episode ${you}`;
  if (you !== other) {
    const behind = Math.abs(you - other);
    const who = you < other ? "You’re" : words[partner.pronoun].is;
    return `${who} ${behind} ${behind === 1 ? "episode" : "episodes"} behind`;
  }
  if (you === 0) return "Not started yet";
  return you >= episodes ? "You both finished it" : `You’re both at episode ${you}`;
}

/** The heading over a list of what one or both of you want. */
export function wantedHeading(who: Who, partner: Partner): string {
  if (who === "both") return "You both want";
  if (who === "you") return "Only you want";
  const { subject, wants } = words[partner.pronoun];
  return `Only ${subject.toLowerCase()} ${wants}`;
}

/** The quieter line under it, which says what to do next. */
export function wantHint(wants: Wants, partner: Partner, justMatched: boolean): string {
  const { subject, hasNot } = words[partner.pronoun];
  if (wants.you !== null && wants.partner !== null) {
    return justMatched ? "Moved to the top of your list" : "On the list you share";
  }
  if (wants.partner !== null) return "Tap the empty bar if you do too";
  if (wants.you !== null) return `${subject} ${hasNot} said yet`;
  return "Tap the left bar if you do";
}
