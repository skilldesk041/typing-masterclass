const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

function readMillis(value) {
    if (value instanceof Timestamp) return value.toMillis();
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number" && Number.isInteger(value)) {
        return value >= 1000000000 && value < 10000000000 ? value * 1000 : value;
    }
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) {
        return Date.parse(value);
    }
    return NaN;
}

function timingPatch(data, playground) {
    const start = readMillis(playground ? data.startedAt : data.startTime);
    const duration = Number(data.duration);
    if (!Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0) return null;
    const end = data.endsAt == null ? start + duration * 1000 : readMillis(data.endsAt);
    if (!Number.isFinite(end) || end <= start) return null;
    const patch = {};
    if (playground) {
        for (const [field, value] of [["startDeadlineAt", start], ["endDeadlineAt", end]]) {
            if (readMillis(data[field]) !== value) patch[field] = Timestamp.fromMillis(value);
        }
    } else {
        if (!(data.startTime instanceof Timestamp)) patch.startTime = Timestamp.fromMillis(start);
        if (!(data.endsAt instanceof Timestamp)) patch.endsAt = Timestamp.fromMillis(end);
        if (!Object.hasOwn(data, "finalizedAt")) patch.finalizedAt = null;
    }
    return patch;
}

async function main() {
    if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080") {
        throw new Error("Start the local Firestore emulator and set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080.");
    }
    const db = getFirestore(initializeApp({ projectId: "demo-ztypers" }));
    const apply = process.argv.includes("--apply");
    const events = await db.collection("competitions").stream();
    async function migrate(ref, playground) {
        const result = await db.runTransaction(async transaction => {
            const fresh = await transaction.get(ref);
            if (!fresh.exists || (!playground && !fresh.data().eventId)) return "skipped";
            const patch = timingPatch(fresh.data(), playground);
            if (!patch) return "invalid or missing timing";
            if (!Object.keys(patch).length) return "already normalized";
            if (apply) transaction.update(ref, patch);
            return apply ? "normalized" : "would normalize";
        });
        console.log(ref.path, result);
    }
    for await (const event of events) await migrate(event.ref, false);
    await migrate(db.collection("settings").doc("playground"), true);
}

if (require.main === module) main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
module.exports = { timingPatch };
