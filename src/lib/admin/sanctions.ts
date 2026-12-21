/**
 * Durations a staff member may pick, cut to what their role allows.
 *
 * The server caps them anyway (`setUserBan` and `applySanction` compare
 * against `suspensionLimitHours`); offering only legal choices saves a
 * refused round trip. `0` means "permanent", which only the owner's
 * `permanentBan` allows.
 */

export type DurationOption = { hours: number; label: string };

const STEPS: DurationOption[] = [
  { hours: 1, label: "1 godzina" },
  { hours: 6, label: "6 godzin" },
  { hours: 24, label: "24 godziny" },
  { hours: 72, label: "3 dni" },
  { hours: 168, label: "7 dni" },
  { hours: 720, label: "30 dni" },
];

export function durationOptions(
  suspensionLimitHours: number | null,
  { allowPermanent }: { allowPermanent: boolean },
): DurationOption[] {
  if (suspensionLimitHours === 0) return [];
  const limited =
    suspensionLimitHours === null
      ? STEPS
      : STEPS.filter((step) => step.hours <= suspensionLimitHours);
  return allowPermanent && suspensionLimitHours === null
    ? [...limited, { hours: 0, label: "Na stałe" }]
    : limited;
}

/** `setUserBan` and `assignUserRole` refuse reasons shorter than this. */
export const MIN_REASON_LENGTH = 3;
export const MAX_REASON_LENGTH = 500;

export function reasonProblem(reason: string): string | null {
  const trimmed = reason.trim();
  if (trimmed.length < MIN_REASON_LENGTH) return "Wpisz powód (co najmniej 3 znaki).";
  if (trimmed.length > MAX_REASON_LENGTH) return "Powód może mieć najwyżej 500 znaków.";
  return null;
}
