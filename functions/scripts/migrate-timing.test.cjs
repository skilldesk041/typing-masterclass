const test = require("node:test");
const assert = require("node:assert/strict");
const { Timestamp } = require("firebase-admin/firestore");
const { timingPatch } = require("./migrate-timing.cjs");

test("legacy event migration preserves its explicit deadline and is idempotent", () => {
    const record = { startTime: "2026-01-01T12:00:00+05:30", duration: 60, endsAt: "2026-01-01T06:30:45Z" };
    const patch = timingPatch(record, false);
    assert.equal(patch.startTime.toMillis(), Date.parse("2026-01-01T06:30:00Z"));
    assert.equal(patch.endsAt.toMillis(), Date.parse(record.endsAt));
    assert.deepEqual(timingPatch({ ...record, ...patch }, false), {});
});

test("Playground epoch seconds normalize without changing legacy display fields", () => {
    const record = { startedAt: 1767225600, duration: 300 };
    const patch = timingPatch(record, true);
    assert.ok(patch.startDeadlineAt instanceof Timestamp);
    assert.equal(patch.endDeadlineAt.toMillis() - patch.startDeadlineAt.toMillis(), 300000);
    assert.equal(Object.hasOwn(patch, "startedAt"), false);
    assert.deepEqual(timingPatch({ ...record, ...patch }, true), {});
});

test("invalid and timezone-ambiguous timing needs manual review", () => {
    assert.equal(timingPatch({ startTime: "12:30", duration: 60 }, false), null);
    assert.equal(timingPatch({ startTime: "2026-01-01T06:30:00", duration: 60 }, false), null);
});
