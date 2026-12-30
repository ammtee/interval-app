import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Digits } from "@/components/ui/digits";
import { TwoBars } from "@/components/ui/two-bars";
import { notLive } from "@/lib/not-live";

export const metadata: Metadata = { title: "Foundation, Interval" };

const colours = [
  { name: "Ground", value: "#121211", use: "Page", swatch: "bg-ground" },
  { name: "Raised", value: "#1C1B1A", use: "Fields and groups", swatch: "bg-raised" },
  { name: "Raised 2", value: "#262422", use: "Blank posters", swatch: "bg-raised-2" },
  { name: "Line", value: "#2E2C2A", use: "Hairlines", swatch: "bg-line" },
  { name: "Ink", value: "#F2F0EB", use: "Text and filled bars", swatch: "bg-ink" },
  { name: "On ink", value: "#171614", use: "Text on the main button", swatch: "bg-on-ink" },
  { name: "Soft", value: "#A6A29A", use: "Secondary text", swatch: "bg-soft" },
  { name: "Danger", value: "#E9573F", use: "Remove and errors", swatch: "bg-danger" },
  { name: "Idle", value: "#8E8A82", use: "Tabs not selected", swatch: "bg-idle" },
  { name: "Outline", value: "#4A4643", use: "Choice outlines", swatch: "bg-outline" },
  { name: "Track", value: "#3A3734", use: "Switch, when off", swatch: "bg-track" },
];

const states = [
  { you: true, partner: true, label: "You both want it" },
  { you: true, partner: false, label: "Only you" },
  { you: false, partner: true, label: "Only your partner" },
  { you: false, partner: false, label: "Nobody yet" },
];

export default function FoundationPage() {
  if (!notLive) notFound();
  return (
    <main className="mx-auto flex max-w-[904px] flex-col gap-12 px-gutter pt-8 pb-16">
      <h1 className="type-display text-32">What fits tonight?</h1>

      <section aria-labelledby="bars" className="flex flex-col gap-5">
        <h2 id="bars" className="type-display text-21">
          The two bars
        </h2>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-4 laptop:grid-cols-4">
          {states.map((state) => (
            <li key={state.label} className="flex items-center gap-3">
              <TwoBars {...state} />
              <span aria-hidden="true">{state.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="colours" className="flex flex-col gap-5">
        <h2 id="colours" className="type-display text-21">
          Colours
        </h2>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 laptop:grid-cols-4">
          {colours.map((colour) => (
            <li key={colour.name} className="flex flex-col gap-2 text-14">
              <span
                className={`h-16 rounded-button border border-track ${colour.swatch}`}
              />
              <span>
                <span className="block font-semibold">{colour.name}</span>
                <span className="block text-soft">{colour.value}</span>
                <span className="block text-soft">{colour.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type" className="flex flex-col gap-5">
        <h2 id="type" className="type-display text-21">
          Type
        </h2>
        <p className="type-display text-60">Coolvetica</p>
        <div className="flex flex-col gap-1">
          <p className="text-16">Poppins 400, for reading</p>
          <p className="text-16 font-medium">Poppins 500, for quiet buttons</p>
          <p className="text-16 font-semibold">Poppins 600, for main buttons</p>
          <p className="text-13 text-soft">13px is the smallest size</p>
        </div>
      </section>

      <section aria-labelledby="digits" className="flex flex-col gap-5">
        <h2 id="digits" className="type-display text-21">
          Clock digits
        </h2>
        <div className="type-display text-60">
          <p data-testid="clock">
            <Digits value="0:25:10" />
          </p>
          <p data-testid="clock">
            <Digits value="1:11:11" />
          </p>
        </div>
        <p className="text-14 text-soft">
          Both lines are the same width, so a running clock stays still.
        </p>
      </section>
    </main>
  );
}
