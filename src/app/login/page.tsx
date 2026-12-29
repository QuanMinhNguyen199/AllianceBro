import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { House } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { isMockLogin, MOCK_ACCOUNTS, MOCK_PASSWORD } from "@/lib/auth/mock-login";
import { PasswordSignIn } from "./password-sign-in";
import { PortfolioFlow } from "./portfolio-flow";
import { SsoSignIn } from "./sso-sign-in";

// The sign-in method depends on env, which must be read at runtime.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const t = useTranslations("common");
  const mock = isMockLogin();

  return (
    <main className="grid min-h-dvh flex-1 grid-rows-[8rem_1fr] bg-card lg:grid-cols-[minmax(28rem,5fr)_7fr] lg:grid-rows-1">
      <div className="mx-auto flex w-full max-w-md min-w-0 flex-col px-6 py-5 lg:py-8">
        <div className="flex items-center justify-between [&>button]:min-h-11">
          <span className="flex items-center gap-3 text-base font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <House aria-hidden className="size-5" />
            </span>
            PPM
          </span>
          <LanguageSwitcher />
        </div>
        <div className="py-8 lg:my-auto lg:py-12">
          <h1 className="text-3xl font-semibold tracking-tight">{t("login")}</h1>
          <p className="mt-2 mb-8 text-base text-pretty text-muted-foreground">
            {t(mock ? "mockLoginHint" : "loginHint")}
          </p>
          <Suspense
            fallback={
              <Button disabled className="min-h-12 w-full">
                {t("loading")}
              </Button>
            }
          >
            {mock ? <PasswordSignIn testAccounts={MOCK_ACCOUNTS} testPassword={MOCK_PASSWORD} /> : <SsoSignIn />}
          </Suspense>
        </div>
      </div>
      <PortfolioFlow className="max-lg:order-first" />
    </main>
  );
}
