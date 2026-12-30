"use client";

import { useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as m from "motion/react-m";
import Image from "next/image";
import { FactsRow } from "@/components/title/facts";
import { TitleHeading } from "@/components/title/title-heading";
import type { Title } from "@/lib/domain/title";

/** How far, or how fast, a card has to go before letting go counts as an answer. */
const farEnough = 110;
const fastEnough = 600;

/** Where an answered card goes. After a match the full screen takes it over. */
export type Leaving = "left" | "right" | "match";

type SwipeCardProps = {
  title: Title;
  /** The one on top. The next one waits behind it, smaller and darker. */
  front: boolean;
  onReply: (yes: boolean) => void;
};

export function SwipeCard({ title, front, onReply }: SwipeCardProps) {
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, (value) => value / 22);
  const yes = useTransform(x, [30, farEnough], [0, 1]);
  const no = useTransform(x, [-farEnough, -30], [1, 0]);

  return (
    <m.div
      data-card={title.id}
      aria-hidden={!front}
      drag={front ? "x" : false}
      dragSnapToOrigin
      dragElastic={1}
      dragConstraints={{ left: 0, right: 0 }}
      dragTransition={{ bounceStiffness: 500, bounceDamping: 45 }}
      onDragEnd={(_, { offset, velocity }) => {
        const thrown = Math.abs(velocity.x) > fastEnough && velocity.x * offset.x > 0;
        if (Math.abs(offset.x) > farEnough || thrown) onReply(offset.x > 0);
      }}
      variants={{
        back: { scale: 0.94, y: 23, opacity: 1 },
        front: { scale: 1, y: 0, opacity: 1 },
        gone: (leaving: Leaving) =>
          still || leaving === "match"
            ? { opacity: 0, transition: { duration: still ? 0.12 : 0.01 } }
            : { x: leaving === "right" ? 560 : -560, transition: { duration: 0.24, ease: "easeOut" } },
      }}
      initial="back"
      animate={front ? "front" : "back"}
      exit="gone"
      transition={{ duration: 0.22, ease: "easeOut" }}
      style={{ x, rotate, backgroundColor: title.tint ?? undefined }}
      className={`absolute inset-y-0 touch-none overflow-hidden rounded-card bg-raised-2 select-none ${front ? "inset-x-0 z-10 cursor-grab active:cursor-grabbing" : "inset-x-2.5"}`}
    >
      {title.posterUrl && (
        <Image
          src={title.posterUrl}
          alt=""
          fill
          sizes="420px"
          loading="eager"
          draggable={false}
          unoptimized={title.posterUrl.endsWith(".svg")}
          className="pointer-events-none object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-62.5 bg-linear-to-b from-transparent to-card-shade" />
      <div className="pointer-events-none absolute inset-x-5 bottom-5 flex flex-col gap-1.75">
        <TitleHeading look="card" level="h2">
          {title.title}
        </TitleHeading>
        <FactsRow title={title} />
      </div>
      <m.span
        aria-hidden="true"
        style={{ opacity: yes }}
        className="absolute top-5 left-5 rounded-button bg-ink px-3.5 py-2 text-16 font-semibold text-on-ink"
      >
        Yes, tonight
      </m.span>
      <m.span
        aria-hidden="true"
        style={{ opacity: no }}
        className="absolute top-5 right-5 rounded-button bg-ground px-3.5 py-2 text-16 font-semibold"
      >
        Not tonight
      </m.span>
      <span
        className={`pointer-events-none absolute inset-0 bg-ground/55 transition-opacity duration-want ${front ? "opacity-0" : ""}`}
      />
    </m.div>
  );
}
