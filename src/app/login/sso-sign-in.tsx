"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@mantine/core";
import { useCallbackUrl } from "./use-callback-url";

export function SsoSignIn() {
  const t = useTranslations("common");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const callbackUrl = useCallbackUrl();

  async function handleSignIn() {
    setPending(true);
    setFailed(false);
    try {
      await signIn("keycloak", { callbackUrl });
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        size="lg"
        disabled={pending}
        aria-busy={pending}
        onClick={handleSignIn}
        fullWidth
        className="group text-base font-semibold"
        rightSection={pending ? (
          <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />
        ) : (
          <ArrowRight aria-hidden className="size-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        )}
      >
        {pending ? t("redirecting") : t("signIn")}
      </Button>
      {failed && (
        <p role="alert" className="mt-3 text-danger">
          {t("signInFailed")}
        </p>
      )}
    </>
  );
}
