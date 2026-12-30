import { initials } from "@/features/demands/model";

export function BusinessCaseOwner({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-caption font-medium text-primary">
        {initials(name)}
      </span>
      <span className="wrap-anywhere">{name}</span>
    </div>
  );
}
