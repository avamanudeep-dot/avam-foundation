"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "@/app/actions";

// Submits to a server action without clearing what the user typed when there is an error.
export function useServerForm(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [state, run, pending] = useActionState(action, { message: "" });
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }
  return { state, pending, onSubmit };
}
