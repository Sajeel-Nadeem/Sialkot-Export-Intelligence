"use client";

import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { Button } from "@/components/ui/button";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { message: string };

export function ConfirmButton({ message, onClick, ...props }: Props) {
  function confirm(event: MouseEvent<HTMLButtonElement>) {
    if (!window.confirm(message)) event.preventDefault();
    onClick?.(event);
  }
  return <Button type="submit" {...props} onClick={confirm} />;
}
