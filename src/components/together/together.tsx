"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { PretendButton, PretendPartner } from "@/components/pretend/pretend-partner";
import { MissingTitle } from "@/components/title/missing-title";
import { Digits } from "@/components/ui/digits";
import { partnerWords, type Partner } from "@/lib/domain/partner";
import {
  cancel,
  clockText,
  countdown,
  filmTime,
  lobby,
  pause,
  play,
  setReady,
  watchedThing,
  type Session,
} from "@/lib/domain/session";
import { formatLength, type Title } from "@/lib/domain/title";
import { useNow } from "./use-now";
import { useScreenAwake } from "./use-screen-awake";

export function Together({ id }: { id: string }) {
  const { bfcacheId } = useRouter();
  const { titles } = useList();
  const title = titles.find((item) => item.id === id);
  // A game is not a film to keep in step, and nothing links here from one.
  if (!title || title.kind === "game") return <MissingTitle />;
  return <Room key={bfcacheId} title={title} />;
}

function Room({ title }: { title: Title }) {
  const { partner } = useList();
  const [session, setSession] = useState<Session>(lobby);
  const running = session.state === "playing";
  // Before the first tick, the moment of the tap is close enough: it shows 3.
  const now = useNow(running) ?? 0;
  useScreenAwake(running);

  // The pretend partner gets ready by themselves, once, so the lobby is never a dead end.
  useEffect(() => {
    const timer = setTimeout(
      () => setSession((current) => setReady(current, "partner", true, Date.now())),
      2500,
    );
    return () => clearTimeout(timer);
  }, []);

  const count = countdown(session, now);
  const time = clockText(filmTime(session, now));
  const step = running ? (count === null ? "playing" : "countdown") : session.state;
  const { heading, text, foot, action, onAction } = steps({
    step,
    session,
    title,
    time,
    partner,
    setSession,
  });
  const ready = () =>
    setSession((current) => setReady(current, "you", !current.you, Date.now()));

  return (
    <main
      className="relative isolate flex min-h-svh flex-col bg-(--tint) pt-[calc(22px+env(safe-area-inset-top))] pb-[calc(34px+env(safe-area-inset-bottom))]"
      style={{ "--tint": title.tint ?? "var(--color-ground)" } as CSSProperties}
    >
      <Art title={title} />
      <div className="flex h-12 items-center justify-between px-3.5">
        <BackLink
          close
          label="Leave"
          fallback={`/title/${title.id}`}
          className="rounded-full bg-(--tint)"
        />
        <PretendControls step={step} session={session} setSession={setSession} />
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
        <Layer shown={step === "lobby" || step === "paused"} grows>
          <div className="flex gap-7.5">
            {step === "lobby" ? (
              <button
                type="button"
                aria-pressed={session.you}
                aria-label="I’m ready"
                onClick={ready}
                className="press"
              >
                <BigBar filled={session.you} />
              </button>
            ) : (
              <BigBar filled />
            )}
            <BigBar filled={session.partner || step !== "lobby"} />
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
        <button
          type="button"
          onClick={onAction}
          className="press mx-auto h-button-lg w-full max-w-105 shrink-0 rounded-button bg-ink text-17 font-semibold text-on-ink"
        >
          {action}
        </button>
        <p className="text-14 text-on-tint">{foot}</p>
      </div>
    </main>
  );
}

type Step = "lobby" | "countdown" | "playing" | "paused";

type StepWords = {
  heading: string;
  text: string;
  foot: string;
  action: string;
  onAction: () => void;
};

/** What each moment says, and what its one button does. */
function steps({
  step,
  session,
  title,
  time,
  partner,
  setSession,
}: {
  step: Step;
  session: Session;
  title: Title;
  time: string;
  partner: Partner;
  setSession: (update: (current: Session) => Session) => void;
}): StepWords {
  const { subject, is, object, sees } = partnerWords(partner);
  const film = watchedThing(title.kind);
  const change = (update: (current: Session, now: number) => Session) => () =>
    setSession((current) => update(current, Date.now()));

  switch (step) {
    case "lobby":
      return {
        heading: session.you
          ? `Waiting for ${object}`
          : session.partner
            ? `${is} ready`
            : "Get ready",
        text: session.you
          ? `Stay at the very start. The countdown begins when ${is.toLowerCase()} ready too.`
          : `Open the ${film} on your own screen and stop at the very start. Then tap your bar.`,
        foot: `${subject} can do this from anywhere`,
        action: session.you ? "Not ready yet" : "I’m ready",
        onAction: change((current, now) => setReady(current, "you", !current.you, now)),
      };
    case "countdown":
      return {
        heading: "Fingers on play",
        text: `Press play on your ${film} when this reaches zero.`,
        foot: "You both see the same countdown",
        action: "Cancel",
        onAction: change(cancel),
      };
    case "playing":
      return {
        heading: "You’re in step",
        text: `Fell behind? Skip your ${film} to the time above.`,
        foot: "Pauses the clock for both of you",
        action: "Take an interval",
        onAction: change(pause),
      };
    case "paused":
      return {
        heading: "Interval",
        text: `Pause your ${film} at ${time}. ${subject} ${sees} this too.`,
        foot: "Tea, snacks or a phone call",
        action: "Start again together",
        onAction: change(play),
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
      {title.posterUrl && (
        <>
          {/* The strip above the art is its own top edge, mirrored, so any poster runs on. */}
          <div className="absolute inset-x-0 top-0 h-16 overflow-hidden">
            <div className="absolute inset-x-0 bottom-0 h-154.5 -scale-y-100">
              <ArtImage src={title.posterUrl} />
            </div>
          </div>
          <div className="absolute inset-x-0 top-16 h-154.5">
            <ArtImage src={title.posterUrl} />
          </div>
        </>
      )}
      <div className="absolute inset-x-0 top-75 bottom-0 bg-linear-to-b from-transparent to-(--tint) to-62%" />
    </div>
  );
}

function ArtImage({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="100vw"
      preload
      unoptimized={src.endsWith(".svg")}
      className="object-cover"
    />
  );
}

function PretendControls({
  step,
  session,
  setSession,
}: {
  step: Step;
  session: Session;
  setSession: (update: (current: Session) => Session) => void;
}) {
  const change = (update: (current: Session, now: number) => Session) => () =>
    setSession((current) => update(current, Date.now()));
  return (
    <PretendPartner>
      {step === "lobby" && (
        <PretendButton
          chosen={session.partner}
          onClick={change((current, now) => setReady(current, "partner", !current.partner, now))}
        >
          Ready
        </PretendButton>
      )}
      {step === "countdown" && <PretendButton onClick={change(cancel)}>Cancel</PretendButton>}
      {step === "playing" && (
        <>
          <PretendButton onClick={change(pause)}>Take an interval</PretendButton>
          <PretendButton
            onClick={() =>
              setSession((current) => ({
                ...current,
                positionMs: current.positionMs + 5 * 60_000,
              }))
            }
          >
            Move the clock on 5 minutes
          </PretendButton>
        </>
      )}
      {step === "paused" && (
        <PretendButton onClick={change(play)}>Start again together</PretendButton>
      )}
    </PretendPartner>
  );
}
