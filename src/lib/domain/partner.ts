import type { Who } from "./home";
import type { Wants } from "./title";

export type Pronoun = "she" | "he" | "they";

/** What this person calls the other one. Each person chooses their own. */
export type Partner = { label: string; pronoun: Pronoun };

const words = {
  she: { subject: "She", wants: "wants", hasNot: "hasn’t" },
  he: { subject: "He", wants: "wants", hasNot: "hasn’t" },
  they: { subject: "They", wants: "want", hasNot: "haven’t" },
};

/** Who wants a title, in one sentence. */
export function wantSentence(wants: Wants, partner: Partner): string {
  const { subject, wants: verb } = words[partner.pronoun];
  if (wants.you !== null && wants.partner !== null) return "You both want this";
  if (wants.partner !== null) return `${subject} ${verb} this`;
  if (wants.you !== null) return "You want this";
  return "Nobody wants this yet";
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
