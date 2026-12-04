import assert from "node:assert/strict";
import { test } from "node:test";
import { recordFrom } from "@obelisk/engine";
import { matchRecordsKey, readMatchRecords, saveMatchRecord } from "./storage.ts";

test("storage reads the newest fifty records from a fresh reader", () => {
  const map = new Map<string, string>();
  const storage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
  for (let n = 0; n <= 50; n++) {
    saveMatchRecord(
      recordFrom({ ruleSet: "classic", first: 0, timeControl: String(n), actions: [] }),
      storage,
    );
  }
  const freshReader = { getItem: (key: string) => map.get(key) ?? null };
  const records = readMatchRecords(freshReader);
  assert.equal(records.length, 50);
  assert.equal(records[0].timeControl, "50");
  assert.equal(records.at(-1)?.timeControl, "1");
  storage.setItem(matchRecordsKey, "broken");
  assert.deepEqual(readMatchRecords(freshReader), []);
});
