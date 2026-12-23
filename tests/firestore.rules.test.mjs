import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';

let environment;
before(async () => {
    environment = await initializeTestEnvironment({
        projectId: 'demo-ztypers',
        firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules', 'utf8') },
    });
});
after(async () => environment?.cleanup());

test('Event telemetry accepts an active timestamp and rejects an expired deadline', async () => {
    await environment.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        const now = Date.now();
        await setDoc(doc(db, 'competitions', 'in-window'), {
            status: 'active', duration: 60, startTime: Timestamp.fromMillis(now - 1000),
        });
        await setDoc(doc(db, 'competitions', 'expired'), {
            status: 'active', duration: 60, startTime: Timestamp.fromMillis(now - 70_000),
        });
    });
    const db = environment.authenticatedContext('participant').firestore();
    const sample = () => ({ lastUpdate: serverTimestamp(), wpm: 10 });
    await assertSucceeds(setDoc(doc(db, 'competitions/in-window/participants/participant'), sample()));
    await assertFails(setDoc(doc(db, 'competitions/expired/participants/participant'), sample()));
});
