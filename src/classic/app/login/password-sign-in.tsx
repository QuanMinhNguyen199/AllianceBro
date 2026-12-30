"use client";

import { useRef, useState, type FormEvent } from "react";
import { getProviders, signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { Input } from "@/classic/components/ui/input";
import { useCallbackUrl } from "@/app/login/use-callback-url";

type SignInError = "wrongCredentials" | "passwordSignInFailed";

interface PasswordSignInProps {
  testAccounts: { username: string; name: string }[];
  testPassword: string;
}

export function PasswordSignIn({ testAccounts, testPassword }: PasswordSignInProps) {
  const t = useTranslations("common");
  const callbackUrl = useCallbackUrl();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<SignInError | null>(null);
  const rejected = error === "wrongCredentials";

  function fail(reason: SignInError) {
    setError(reason);
    setPending(false);
    passwordRef.current?.focus();
  }

  function fillTestAccount(username: string) {
    if (!usernameRef.current || !passwordRef.current) return;
    usernameRef.current.value = username;
    passwordRef.current.value = testPassword;
    setError(null);
    submitRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      // signIn() leaves for an error page when the server is unreachable, so check first.
      if (!(await getProviders())) return fail("passwordSignInFailed");
      const result = await signIn("mock", {
        username: String(data.get("username")),
        password: String(data.get("password")),
        redirect: false,
      });
      if (result?.ok && !result.error) window.location.assign(callbackUrl);
      else fail(result?.error === "CredentialsSignin" ? "wrongCredentials" : "passwordSignInFailed");
    } catch {
      fail("passwordSignInFailed");
    }
  }

  const field = {
    required: true,
    "aria-invalid": rejected,
    "aria-describedby": error ? "sign-in-error" : undefined,
    onChange: () => setError(null),
  };

  return (
    // POST keeps the password out of the URL if the form is sent before hydration.
    <form method="post" onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="username" className="block text-body font-medium">
          {t("username")}
        </label>
        <Input
          {...field}
          ref={usernameRef}
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          className="h-12 px-3 md:text-base"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-body font-medium">
          {t("password")}
        </label>
        <div className="relative">
          <Input
            {...field}
            ref={passwordRef}
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            className="h-12 pr-13 pl-3 md:text-base"
          />
          <Button
            type="button"
            variant="ghost"
            aria-label={t(visible ? "hidePassword" : "showPassword")}
            onClick={() => setVisible(!visible)}
            className="absolute top-0.5 right-0.5 size-11 cursor-pointer text-muted-foreground active:not-aria-[haspopup]:translate-y-0"
          >
            {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </Button>
        </div>
      </div>
      {error && (
        <p id="sign-in-error" role="alert" className="text-body text-danger">
          {t(error)}
        </p>
      )}
      <Button
        ref={submitRef}
        type="submit"
        size="lg"
        disabled={pending}
        aria-busy={pending}
        className="min-h-12 w-full cursor-pointer bg-clip-border gap-3 px-4 py-3 text-base font-semibold whitespace-normal hover:bg-primary-hover motion-reduce:transition-none"
      >
        {t(pending ? "signingIn" : "passwordSignIn")}
        {pending && <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />}
      </Button>
      <div role="group" aria-labelledby="test-accounts" className="pt-3">
        <p id="test-accounts" className="text-body text-muted-foreground">
          {t("testAccounts", { password: testPassword })}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {testAccounts.map(({ username, name }) => (
            <Button
              key={username}
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => fillTestAccount(username)}
              className="h-auto min-h-14 cursor-pointer flex-col items-start gap-0.5 px-3 py-2 text-left whitespace-normal"
            >
              <span>{name}</span>
              <span className="font-normal text-muted-foreground">{username}</span>
            </Button>
          ))}
        </div>
      </div>
    </form>
  );
}
