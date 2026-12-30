"use client";

import { useFormStatus } from "react-dom";
import { mainButton } from "@/components/ui/button";

export function GoogleButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" aria-disabled={pending} className={`${mainButton} w-full`}>
      {pending ? "Opening Google" : "Continue with Google"}
    </button>
  );
}
