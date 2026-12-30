"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { useOnline } from "@/components/list/use-online";
import { BackLink } from "@/components/nav/back-link";
import { MissingTitle } from "@/components/title/missing-title";
import { quietButton } from "@/components/ui/button";
import { Digits } from "@/components/ui/digits";
import { partnerWords, type Partner } from "@/lib/domain/partner";
import { clockText, countdown, filmTime, watchedThing } from "@/lib/domain/session";
import { FullArt } from "@/components/title/full-art";
import { formatLength, fullArt, type Title } from "@/lib/domain/title";
import { useRoom, type Room } from "./use-room";
import { useScreenAwake } from "./use-screen-awake";

export function Together({ id }: { id: string }) {
  const { bfcacheId } = useRouter();
  const { titles } = useList();
  const title = titles.find((item) => item.id === id);
  // A game is not a film to keep in step, and nothing links here from one.
  if (!title || title.kind === "game") return <MissingTitle />;
  return <Open key={bfcacheId} title={title} />;
}

function Open({ title }: { title: Title }) {
  const { partner, titles, joined, owner } = useList();
  const online = useOnline();
  const room = useRoom(title.id);
  const { place, session, now, ready, partnerReady } = room;
  const step = place.name === "in" ? room.step : null;
  const running = step === "countdown" || step === "playing";
  useScreenAwake(place.name === "in");

  const count = session && now !== null ? countdown(session, now) : null;
  const time = clockText(session && now !== null ? filmTime(session, now) : 0);
  const busy = place.name === "busy" ? place.session : null;
  const { heading, text, foot, action } = !joined
    ? needsTwo(owner)
    : wordsFor({
        room, title, time, partner, lost: room.lost || !online,
        other: busy && { id: busy.titleId, name: titles.find((item) => item.id === busy.titleId)?.title ?? "something else" },
      });

  return (
    <main
      className="relative isolate flex min-h-svh flex-col bg-(--tint) pt-[calc(22px+env(safe-area-inset-top))] pb-[calc(34px+env(safe-area-inset-bottom))]"
      style={{ "--tint": title.tint ?? "var(--color-ground)" } as CSSProperties}
    >
      <Art title={title} />
      <div className="flex h-12 items-center px-3.5">
        <BackLink
          close
          label="Leave"
          fallback={`/title/${title.id}`}
          className="rounded-full bg-(--tint)"
        />
      </div>
      <div className="mt-3.5 h-13.5 shrink-0 px-gutter">
        {step === "lobby" && (
          <div className="tile mx-auto grid max-w-105 grid-cols-2 gap-1 rounded-group p-1 text-15 font-semibold">
            <span
              aria-current="true"
              className="flex h-11.5 items-center justify-center rounded-segment bg-ink text-on-ink"
            >
              We both have it
            </span>
            <Link href="/send" className="flex h-11.5 items-center justify-center rounded-segment">
              Send it to {partnerWords(partner).object}
            </Link>
          </div>
        )}
      </div>
      <div className="mt-3.5 px-gutter text-center">
        <h1 className="text-17 font-semibold">{title.title}</h1>
        {title.runtimeMin !== null && (
          <p className="mt-0.5 text-15 text-on-tint">{formatLength(title.runtimeMin)}</p>
        )}
      </div>

      <div className="mt-4.5 grid h-56.5 shrink-0 place-items-center *:col-start-1 *:row-start-1">
        <Layer shown={!running} grows>
          <div className="flex gap-7.5">
            {step === "lobby" ? (
              <button
                type="button"
                aria-pressed={ready}
                aria-label="I’m ready"
                onClick={room.toggleReady}
                className="press"
              >
                <BigBar filled={ready} />
              </button>
            ) : (
              <BigBar filled={step !== null} />
            )}
            <BigBar filled={step === "lobby" ? partnerReady : step !== null} />
          </div>
        </Layer>
        <Layer shown={step === "countdown"}>
          <p aria-live="assertive" className="type-display text-230">
            {count}
          </p>
        </Layer>
        <Layer shown={step === "playing"}>
          <p role="timer" className="type-display text-92">
            <Digits value={time} />
          </p>
        </Layer>
      </div>
      <div
        aria-hidden="true"
        className={`mt-2.5 flex h-5.5 justify-center gap-7.5 text-15 font-semibold ${step === "lobby" ? "" : "invisible"}`}
      >
        <span className="w-21 text-center">You</span>
        <span className="w-21 truncate text-center">{partner.label}</span>
      </div>

      <div aria-live="polite" className="mt-10.5 mb-5 px-7 text-center">
        <p className="type-display text-40">{heading}</p>
        <p className="mx-auto mt-3 max-w-77.5 text-16 leading-6 text-on-tint">{text}</p>
      </div>
      <div className="mt-auto flex flex-col gap-11.25 px-gutter text-center">
        {action &&
          ("href" in action ? (
            <Link href={action.href} replace={action.replace} className={`flex items-center justify-center ${bigButton}`}>
              {action.text}
            </Link>
          ) : (
            <button type="button" onClick={action.do} aria-disabled={room.acting} className={bigButton}>
              {action.text}
            </button>
          ))}
        {typeof foot === "string" ? (
          <p className="text-14 text-on-tint">{foot}</p>
        ) : (
          foot && (
            // As tall as the finger needs, in the space the words have.
            <button type="button" onClick={foot.do} className={`mx-auto -my-3 px-4 ${quietButton}`}>
              {foot.text}
            </button>
          )
        )}
      </div>
    </main>
  );
}

const bigButton =
  "press mx-auto h-button-lg w-full max-w-105 shrink-0 rounded-button bg-ink text-17 font-semibold text-on-ink";

type Words = {
  heading: string;
  text: string;
  /** Under the button: a few words, or something quieter to do. */
  foot?: string | { text: string; do: () => void };
  action?: { text: string; do: () => void } | { text: string; href: `/title/${string}/together` | "/settings"; replace?: boolean };
};

function needsTwo(owner: boolean): Words {
  return {
    heading: "It takes two",
    text: "The other person has not joined your list yet.",
    ...(owner && { action: { text: "Send an invite", href: "/settings" as const } }),
  };
}

/** What each moment says, and what its one button does. */
function wordsFor({ room, title, time, partner, lost, other }: {
  room: Room;
  title: Title;
  time: string;
  partner: Partner;
  /** The server cannot be reached. The clock goes on, because it needs nobody. */
  lost: boolean;
  /** The title that is under way instead of this one. */
  other: { id: string; name: string } | null;
}): Words {
  const { subject, is, object, sees } = partnerWords(partner);
  const film = watchedThing(title.kind);
  const { place, ready, partnerReady, partnerHere } = room;

  switch (place.name) {
    case "opening":
      return { heading: "One moment", text: "Setting your clock to the same time." };
    case "failed":
      return {
        heading: "It didn’t open",
        text: "Check your connection, then try again.",
        action: { text: "Try again", do: () => room.open(false) },
      };
    case "ended":
      return {
        heading: "This has ended",
        text: "One of you started something else, or it was over a while ago.",
        action: { text: "Start again", do: () => room.open(false) },
      };
    case "busy":
      return {
        heading: "Already watching",
        text: `The two of you are in the middle of ${other?.name}. Starting this ends it.`,
        action: { text: "Go back to it", href: `/title/${other?.id}/together`, replace: true },
        foot: { text: "Start this instead", do: () => room.open(true) },
      };
  }

  // Opened again with nobody else there: perhaps last night's, or the episode before.
  const startOver = place.resumed && !partnerHere && { text: "Start from the beginning", do: () => room.open(true) };
  switch (room.step) {
    case "countdown":
      return {
        heading: "Fingers on play",
        text: `Press play on your ${film} when this reaches zero.`,
        foot: "You both see the same countdown",
        action: { text: "Cancel", do: room.pause },
      };
    case "playing":
      return {
        heading: "You’re in step",
        text: lost
          ? "No connection. Your clock is still right, but an interval can’t reach you."
          : `Fell behind? Skip your ${film} to the time above.`,
        foot: startOver || "Pauses the clock for both of you",
        action: { text: "Take an interval", do: room.pause },
      };
    case "paused":
      return {
        heading: "Interval",
        text: `Pause your ${film} at ${time}. ${subject} ${sees} this too.`,
        foot: startOver || "Tea, snacks or a phone call",
        action: { text: "Start again together", do: room.play },
      };
    default:
      return {
        heading: ready ? `Waiting for ${object}` : partnerReady ? `${is} ready` : "Get ready",
        text: ready
          ? `Stay at the very start. The countdown begins when ${is.toLowerCase()} ready too.`
          : `Open the ${film} on your own screen and stop at the very start. Then tap your bar.`,
        foot: `${subject} can do this from anywhere`,
        action: { text: ready ? "Not ready yet" : "I’m ready", do: room.toggleReady },
      };
  }
}

/** The bars, the countdown and the clock share one place and take turns in it. */
function Layer({
  shown,
  grows = false,
  children,
}: {
  shown: boolean;
  /** The two bars also grow a little as they replace the clock. */
  grows?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      inert={!shown}
      className={`transition-[opacity,scale] duration-interval ease-settle ${shown ? "" : `opacity-0 ${grows ? "scale-80" : ""}`}`}
    >
      {children}
    </div>
  );
}

function BigBar({ filled }: { filled: boolean }) {
  return (
    <span className="relative block h-56.5 w-21 overflow-hidden rounded-group after:absolute after:inset-0 after:rounded-group after:border-3 after:border-ink">
      <span
        className={`absolute inset-0 origin-bottom bg-ink transition-transform duration-want ease-out ${filled ? "" : "scale-y-0"}`}
      />
    </span>
  );
}

function Art({ title }: { title: Title }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-170.5 max-h-full">
      {fullArt(title) && (
        <>
          {/* The strip above the art is its own top edge, mirrored, so any poster runs on. */}
          <div className="absolute inset-x-0 top-0 h-16 overflow-hidden">
            <div className="absolute inset-x-0 bottom-0 h-154.5 -scale-y-100">
              <FullArt title={title} sizes="100vw" urgent />
            </div>
          </div>
          <div className="absolute inset-x-0 top-16 h-154.5">
            <FullArt title={title} sizes="100vw" urgent />
          </div>
        </>
      )}
      <div className="absolute inset-x-0 top-75 bottom-0 bg-linear-to-b from-transparent to-(--tint) to-62%" />
    </div>
  );
}
