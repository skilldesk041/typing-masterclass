const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

test("Event finalizer persists verified standings and is safe to rerun", async () => {
    assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
    assert.equal(process.env.GCLOUD_PROJECT, "demo-ztypers");
    const { finalizeExpiredEvents } = require("../index.js");
    const { getFirestore, Timestamp } = require("firebase-admin/firestore");
    const db = getFirestore();
    const id = "test-" + randomUUID();
    const competition = db.collection("competitions").doc(id);
    const event = db.collection("events").doc(id);
    const history = db.collection("competition_history").doc("event_" + id);
    const higher = competition.collection("participants").doc("first");
    const provisional = competition.collection("participants").doc("provisional");
    try {
        await Promise.all([
            event.set({ status: "live", competitionId: id }),
            competition.set({
                status: "active", eventId: id, duration: 60,
                startTime: Timestamp.fromMillis(Date.now() - 90_000), finalizedAt: null,
            }),
            higher.set({
                name: "Verified", serverVerified: true, wpm: 44, accuracy: 98,
                score: 43, totalKeystrokes: 220, mistakes: 1, progress: 100, finishedAt: Timestamp.now(),
            }),
            provisional.set({ name: "Provisional", score: 1000, serverVerified: false }),
        ]);
        await finalizeExpiredEvents.run({});
        const first = (await history.get()).data();
        assert.equal(first.participants.length, 1);
        assert.equal(first.participants[0].rank, 1);
        assert.equal(first.participants[0].totalTyped, 220);
        assert.equal((await event.get()).data().status, "completed");
        assert.equal((await competition.get()).data().status, "completed");
        await finalizeExpiredEvents.run({});
        assert.deepEqual((await history.get()).data(), first);
    } finally {
        await Promise.all([higher, provisional, event, competition, history].map(ref => ref.delete()));
    }
});
