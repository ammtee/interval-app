"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrowseIcon, CheckIcon, HomeIcon, PlusIcon } from "@/components/ui/icons";
import { useScrolledDown } from "./use-scrolled-down";

const tabs = [
  { href: "/", label: "Home", Icon: HomeIcon, solid: true },
  { href: "/browse", label: "Browse", Icon: BrowseIcon, solid: true },
  { href: "/add", label: "Add", Icon: PlusIcon, solid: false },
  { href: "/finished", label: "Finished", Icon: CheckIcon, solid: false },
];

const loadFeatures = () => import("./motion-features").then((module) => module.default);

/** The curve and time from the motion table. */
const settle = { duration: 0.26, ease: [0.2, 0.8, 0.2, 1] as const };

/** The floating glass bar. It shrinks while scrolling down and returns on the way up. */
export function BottomBar() {
  const pathname = usePathname();
  const small = useScrolledDown(pathname);
  const change = `${pathname} ${small}`;

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={settle}>
        <m.div
          layoutRoot
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-6 pb-[calc(22px+env(safe-area-inset-bottom))]"
        >
          <m.nav
            layout
            layoutDependency={change}
            aria-label="Main"
            style={{ borderRadius: 32 }}
            className={`glass pointer-events-auto flex gap-0.5 px-1.5 ${small ? "h-nav-small w-nav-narrow" : "h-nav w-full max-w-nav-wide"}`}
          >
            {tabs.map(({ href, label, Icon, solid }) => {
              const current = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={current ? "page" : undefined}
                  className={`relative flex min-w-0 items-center justify-center rounded-nav-item text-15 font-semibold basis-0 ${current ? "grow-[1.9]" : "grow"}`}
                >
                  {current && (
                    <m.span
                      layout
                      layoutId="current-tab"
                      layoutDependency={change}
                      style={{ borderRadius: 26 }}
                      className="absolute inset-x-0 inset-y-1.5 bg-glass-current"
                    />
                  )}
                  <m.span
                    layout
                    layoutDependency={change}
                    className="relative flex items-center gap-2"
                  >
                    <Icon filled={current && solid} />
                    {current && !small && <span>{label}</span>}
                  </m.span>
                </Link>
              );
            })}
          </m.nav>
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
