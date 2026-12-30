import type { ReactNode } from "react";
import {
  ClockIcon,
  FilmIcon,
  GameIcon,
  SeriesIcon,
  StarIcon,
} from "@/components/ui/icons";
import {
  episodeCount,
  formatLength,
  formatRating,
  kindName,
  lengthFact,
  releaseText,
  type Title,
} from "@/lib/domain/title";

const kindIcon = { movie: FilmIcon, series: SeriesIcon, game: GameIcon };

/** Up to three facts, each with an icon. Anything unknown is left out. */
export function FactsRow({ title }: { title: Title }) {
  const length = lengthFact(title);
  const KindIcon = kindIcon[title.kind];
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-16 font-medium">
      {title.imdbRating !== null && (
        <Fact icon={<StarIcon className="size-4.75" />}>
          <span className="sr-only">IMDb </span>
          {formatRating(title.imdbRating)}
        </Fact>
      )}
      {length && <Fact icon={<ClockIcon className="size-4.75" strokeWidth={1.8} />}>{length}</Fact>}
      <Fact icon={<KindIcon className="size-4.75" strokeWidth={1.8} />}>
        <span className="sr-only">{kindName[title.kind]}, </span>
        {title.genre}
      </Fact>
    </ul>
  );
}

export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.75">
      {icon}
      <span>{children}</span>
    </li>
  );
}

type Column = { label: string; value: string; share: string; star?: boolean };

function columns(title: Title): Column[] {
  const list: (Column | null)[] = [
    title.imdbRating === null
      ? null
      : { label: "IMDb", value: formatRating(title.imdbRating), share: "1fr", star: true },
    middleColumn(title),
    { label: kindName[title.kind], value: title.genre, share: "1.25fr" },
  ];
  const release = releaseText(title);
  if (release) list.push({ label: "Year", value: release, share: "1fr" });
  return list.filter((column) => column !== null);
}

function middleColumn(title: Title): Column | null {
  if (title.kind === "game") {
    return title.platforms.length === 0
      ? null
      : { label: "Platforms", value: title.platforms.join(", "), share: "1.25fr" };
  }
  const episodes = episodeCount(title);
  if (title.kind === "series" && episodes > 0) {
    return { label: "Episodes", value: `${episodes}`, share: "1.25fr" };
  }
  return title.runtimeMin === null
    ? null
    : { label: "Length", value: formatLength(title.runtimeMin), share: "1.25fr" };
}

/** Four columns on the title page, value above label. Unknown ones are left out. */
export function FactColumns({ title }: { title: Title }) {
  const shown = columns(title);
  return (
    <dl
      className="grid"
      style={{ gridTemplateColumns: shown.map((column) => column.share).join(" ") }}
    >
      {shown.map(({ label, value, star }) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end gap-px border-l border-divide pl-3.5 first:border-0 first:pl-0"
        >
          <dt className="text-13 text-on-tint">{label}</dt>
          <dd
            className={`flex items-center gap-1.5 font-semibold ${value.length > 9 ? "min-h-6.75 text-15 leading-tight" : "text-18"}`}
          >
            {star && <StarIcon className="size-4.5" />}
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
