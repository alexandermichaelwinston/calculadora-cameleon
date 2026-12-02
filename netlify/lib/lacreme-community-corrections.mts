// Owner-authorized revision on 2026-12-01 for the original visit and photo update.
// Keep the stored originals intact; apply the same correction on both read routes.
const fredsVisitIds = new Set([
  "community-1795486871953-15c3420b-43b2-447b-84be-53569d51a702",
  "community-1795486752901-467320fb-9878-49f8-9d2b-ebd7c453c31c",
]);

export function applyCommunityCorrections(value: any) {
  if (
    !value ||
    typeof value !== "object" ||
    !fredsVisitIds.has(value.id) ||
    value.name !== "Fred’s Place Coffee Shop" ||
    value.displayName !== "Michael Alexander" ||
    value.chiles !== 4.8
  ) return value;

  return {
    ...value,
    chiles: 4.2,
    note: typeof value.note === "string"
      ? value.note.replace(
          "Our rating: 4.8 out of 5 chilies.",
          "Our rating: 4.2 out of 5 chilies."
        )
      : value.note,
  };
}
