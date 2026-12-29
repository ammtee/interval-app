"use client";

import { useRouter } from "next/navigation";
import { useList } from "@/components/list/list-provider";
import { MissingTitle } from "@/components/title/missing-title";
import { DetailsForm } from "./details-form";

export function EditTitle({ id }: { id: string }) {
  const router = useRouter();
  const { titles, changeDetails, cameFromApp } = useList();
  const title = titles.find((item) => item.id === id);
  if (!title) return <MissingTitle />;
  const { kind, region, genre, releaseYear, moods, moodsSuggested } = title;
  return (
    <main>
      <DetailsForm
        key={router.bfcacheId}
        heading="Change details"
        action="Save"
        id={id}
        initial={{ title: title.title, kind, region, genre, releaseYear, moods, moodsSuggested }}
        onSave={(details) => {
          changeDetails(id, details);
          if (cameFromApp()) router.back();
          else router.replace(`/title/${id}`);
        }}
      />
    </main>
  );
}
