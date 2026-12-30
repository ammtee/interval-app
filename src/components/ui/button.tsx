/* Looks shared by links and buttons, so a link never has to pretend to be a button. */

const base =
  "press flex items-center justify-center rounded-button text-16 whitespace-nowrap h-button";

export const mainButton = `${base} bg-ink font-semibold text-on-ink`;
export const outlineButton = `${base} border border-rim px-5 font-medium text-ink`;
/** For something that cannot be undone. */
export const dangerButton = `${base} border border-rim px-5 font-medium text-danger`;
export const iconButton = `${base} w-button shrink-0 border border-rim text-ink`;
export const quietButton =
  "press flex min-h-touch items-center text-15 font-semibold";
