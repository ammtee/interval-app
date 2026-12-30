import Image from "next/image";
import { CheckIcon } from "@/components/ui/icons";
import type { Answer, Choice } from "@/lib/domain/review";
import { kindName } from "@/lib/domain/title";

/** Posters side by side. Tapping one picks it, and tapping again takes that back. */
export function ChoiceRow({
  choices,
  picks,
  onToggle,
}: {
  choices: Choice[];
  picks: Answer;
  onToggle: (choice: Choice) => void;
}) {
  return (
    <ul className="-mx-gutter mt-3.5 scroll-row flex gap-2.5 px-gutter pt-1 pb-1 laptop:-mx-1 laptop:flex-wrap laptop:gap-y-5 laptop:px-1">
      {choices.map((choice) => {
        const picked = picks.some(({ key }) => key === choice.key);
        const facts = [choice.year ?? "No year", kindName[choice.kind].toLowerCase()].join(", ");
        return (
          <li key={choice.key} className="w-poster-small shrink-0">
            <button
              type="button"
              aria-pressed={picked}
              aria-label={`${choice.title}, ${facts}`}
              onClick={() => onToggle(choice)}
              className="group press block w-full rounded-poster text-left"
            >
              <span className="relative block aspect-2/3 overflow-hidden rounded-poster bg-raised-2 group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-ink">
                {choice.posterUrl ? (
                  <Image
                    src={choice.posterUrl}
                    alt=""
                    fill
                    sizes="92px"
                    unoptimized={choice.posterUrl.endsWith(".svg")}
                    className="object-cover"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-end p-2 text-13 text-soft">No artwork</span>
                )}
                {picked && (
                  <span className="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-poster bg-ink text-on-ink">
                    <CheckIcon className="size-4.5" />
                  </span>
                )}
              </span>
              <span className="mt-2 line-clamp-2 text-13 leading-caption wrap-break-word">{choice.title}</span>
              <span className="block text-13 leading-caption text-soft">{facts}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
