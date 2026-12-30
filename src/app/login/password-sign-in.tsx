"use client";

import { useRef, useState, type FormEvent } from "react";
import { getProviders, signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button, TextInput } from "@mantine/core";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { useCallbackUrl } from "./use-callback-url";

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
    withAsterisk: false,
    size: "lg",
    error: rejected,
    "aria-describedby": error ? "sign-in-error" : undefined,
    onChange: () => setError(null),
  };

  return (
    // POST keeps the password out of the URL if the form is sent before hydration.
    <form method="post" onSubmit={handleSubmit} className="space-y-5">
      <TextInput
        {...field}
        ref={usernameRef}
        id="username"
        name="username"
        label={t("username")}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        classNames={{ input: "text-base" }}
      />
      <TextInput
        {...field}
        ref={passwordRef}
        id="password"
        name="password"
        label={t("password")}
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        classNames={{ input: "text-base" }}
        rightSection={
          <IconAction size={44} label={t(visible ? "hidePassword" : "showPassword")} onClick={() => setVisible(!visible)} className="text-muted-foreground">
            {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </IconAction>
        }
      />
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
        fullWidth
        className="text-base font-semibold"
        rightSection={pending && <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />}
      >
        {t(pending ? "signingIn" : "passwordSignIn")}
      </Button>
      <div role="group" aria-labelledby="test-accounts" className="pt-3">
        <p id="test-accounts" className="text-body text-muted-foreground">
          {t("testAccounts", { password: testPassword })}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {testAccounts.map(({ username, name }) => (
            <Button
              key={username}
              variant="default"
              disabled={pending}
              onClick={() => fillTestAccount(username)}
              className="h-14 px-3"
              classNames={{ inner: "justify-start", label: "flex-col items-start justify-center gap-0.5" }}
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
