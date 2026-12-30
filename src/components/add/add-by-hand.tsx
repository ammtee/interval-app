"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useList } from "@/components/list/list-provider";
import { DetailsForm } from "./details-form";

export function AddByHand() {
  const router = useRouter();
  const typed = useSearchParams().get("title") ?? "";
  const { addTitle } = useList();
  return (
    <main>
      <DetailsForm
        // Opening this again starts a new form. Going back to it keeps what was typed.
        key={router.bfcacheId}
        heading="Add by hand"
        action="Add to list"
        initial={{
          title: typed.slice(0, 200),
          kind: "movie",
          region: null,
          genre: "",
          releaseYear: null,
          moods: [],
          moodsSuggested: true,
        }}
        onSave={(details) => {
          const id = addTitle(details);
          if (id) router.replace(`/title/${id}`);
        }}
      />
    </main>
  );
}
