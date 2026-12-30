"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useList } from "@/components/list/list-provider";
import { MissingTitle } from "@/components/title/missing-title";
import type { Details } from "@/lib/domain/categories";
import type { Title } from "@/lib/domain/title";
import { changed } from "@/lib/domain/change";
import { DetailsForm } from "./details-form";

export function EditTitle({ id }: { id: string }) {
  const router = useRouter();
  const { titles } = useList();
  const title = titles.find((item) => item.id === id);
  if (!title) return <MissingTitle />;
  return <EditForm key={router.bfcacheId} title={title} />;
}

function EditForm({ title }: { title: Title }) {
  const router = useRouter();
  const { changeDetails, cameFromApp } = useList();
  const { id } = title;
  // As it was when this opened. The full details of a new title can arrive while it is open.
  const [initial] = useState<Details>(() => {
    const { kind, region, genre, releaseYear, moods, moodsSuggested } = title;
    return { title: title.title, kind, region, genre, releaseYear, moods, moodsSuggested };
  });
  return (
    <main>
      <DetailsForm
        heading="Change details"
        action="Save"
        id={id}
        initial={initial}
        onSave={(details) => {
          if (!changeDetails(id, changed(initial, details))) return;
          if (cameFromApp()) router.back();
          else router.replace(`/title/${id}`);
        }}
      />
    </main>
  );
}
