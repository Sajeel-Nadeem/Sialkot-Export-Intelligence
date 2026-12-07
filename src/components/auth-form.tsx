"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction] = useActionState<AuthState, FormData>(action, {});
  return (
    <form action={formAction} className="form-stack">
      {mode === "register" && <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={10} placeholder={mode === "register" ? "At least 10 characters" : undefined} /></label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <SubmitButton>{mode === "login" ? "Sign in" : "Create account"}</SubmitButton>
      <p className="form-footnote">{mode === "login" ? <>New to SEI? <Link href="/register">Create an account</Link></> : <>Already registered? <Link href="/login">Sign in</Link></>}</p>
    </form>
  );
}
