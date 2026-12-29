import { useTranslations } from "next-intl";

export function NoAccess() {
  const t = useTranslations();
  return (
    <p className="m-auto p-6 text-center text-muted-foreground">
      {t("common.denied")}
    </p>
  );
}
