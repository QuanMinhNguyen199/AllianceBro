"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { useCallbackUrl } from "@/app/login/use-callback-url";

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
        className="group min-h-12 w-full cursor-pointer bg-clip-border gap-3 px-4 py-3 text-base font-semibold whitespace-normal hover:bg-primary-hover motion-reduce:transition-none"
      >
        {pending ? t("redirecting") : t("signIn")}
        {pending ? (
          <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />
        ) : (
          <ArrowRight aria-hidden className="size-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        )}
      </Button>
      {failed && (
        <p role="alert" className="mt-3 text-danger">
          {t("signInFailed")}
        </p>
      )}
    </>
  );
}
