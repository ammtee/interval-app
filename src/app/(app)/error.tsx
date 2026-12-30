"use client";

import { useEffect } from "react";
import { Message } from "@/components/states/message";
import { mainButton } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Message
      title="That did not work"
      action={
        <button type="button" onClick={() => retry()} className={`${mainButton} px-5`}>
          Try again
        </button>
      }
    >
      Something went wrong on this screen. Your list is safe.
    </Message>
  );
}
