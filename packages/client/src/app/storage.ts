import type { MatchRecord } from "@obelisk/engine";

export const matchRecordsKey = "obelisk.matchRecords.v1";
const maxRecords = 50;

function looksLikeRecord(value: unknown): value is MatchRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<MatchRecord>;
  return (
    Number.isInteger(record.rulesVersion) &&
    (record.ruleSet === "classic" || record.ruleSet === "arsenal") &&
    (record.first === 0 || record.first === 1) &&
    Array.isArray(record.actions) &&
    record.actions.every((action) => typeof action === "string")
  );
}

export function readMatchRecords(storage?: Pick<Storage, "getItem">): MatchRecord[] {
  try {
    const records: unknown = JSON.parse((storage ?? localStorage).getItem(matchRecordsKey) ?? "[]");
    return Array.isArray(records) ? records.filter(looksLikeRecord).slice(0, maxRecords) : [];
  } catch {
    return [];
  }
}

export function saveMatchRecord(record: MatchRecord, storage?: Pick<Storage, "getItem" | "setItem">) {
  try {
    const target = storage ?? localStorage;
    target.setItem(
      matchRecordsKey,
      JSON.stringify([record, ...readMatchRecords(target)].slice(0, maxRecords)),
    );
  } catch {
    // A full or disabled store must not interrupt the match result.
  }
}
