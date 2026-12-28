import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

test('Spark Playground accepts only active student samples and a single finish', async t => {
    const rules = readFileSync(new URL('../firestore.spark.rules', import.meta.url), 'utf8');
    const env = await initializeTestEnvironment({
        projectId: 'demo-spark-check',
        firestore: {
            host: '127.0.0.1', port: Number(process.env.SPARK_TEST_PORT || 8188),
            rules,
        },
    });
    t.after(() => env.cleanup());
    const staffList = rules.split('function staff()')[1].split('}')[0];
    const admins = [...staffList.matchAll(/'([^']+)'/g)].map(match => match[1]);
    if (!admins.length) throw new Error('Expected an explicit staff UID list');
    for (const uid of admins) {
        const admin = env.authenticatedContext(uid).firestore();
        await assertSucceeds(getDoc(doc(admin, 'users', uid)));
        for (const countdownSeconds of [10, 0]) {
            await assertSucceeds(setDoc(doc(admin, 'settings/playground'), {
                status: 'active', countdownSeconds,
            }, { merge: true }));
        }
    }
    const visitor = env.authenticatedContext('unlisted', { email: 'visitor@example.com' }).firestore();
    await assertFails(setDoc(doc(visitor, 'settings/playground'), { status: 'active' }));
    await assertFails(getDoc(doc(visitor, 'users/unlisted')));
    const now = Date.now();
    const startedAt = new Date(now - 5000).toISOString();
    const path = 'playground_participants/test';
    await env.withSecurityRulesDisabled(async ctx => {
        const db = ctx.firestore();
        await setDoc(doc(db, 'settings/playground'), {
            startedAt, startDeadlineAt: new Date(now - 5000), endDeadlineAt: new Date(now + 60000),
            paragraph: 'a'.repeat(300), selectedStudentIds: ['test'], status: 'active',
        });
        await setDoc(doc(db, 'student_sessions/test'), {
            uid: 'owner', instituteId: 'team', studentName: 'Test', expiresAt: new Date(now + 60000),
        });
    });
    const anonymous = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(anonymous, 'settings/playground'), { status: 'ended' }));
    await assertFails(getDoc(doc(anonymous, 'students/test')));
    await assertFails(getDoc(doc(anonymous, 'student_sessions/test')));
    await assertFails(setDoc(doc(anonymous, 'student_sessions/test'), { uid: 'other' }));
    await assertSucceeds(getDoc(doc(anonymous, 'settings/playground')));
    const participant = doc(env.authenticatedContext('owner').firestore(), path);
    const other = env.authenticatedContext('other').firestore();
    const sample = {
        name: 'Test', instituteId: 'team', studentId: 'test', roundStartedAt: startedAt,
        updatedAt: serverTimestamp(), serverVerified: false, finished: false, wpm: 12,
        accuracy: 100, score: 12, totalTyped: 12, correctChars: 12, progress: 4,
        wpmHistory: [], accuracyHistory: [],
    };
    await assertFails(getDoc(doc(other, 'students/test')));
    await assertFails(setDoc(doc(other, path), sample));
    await assertFails(setDoc(participant, { ...sample, serverVerified: true }));
    await assertFails(setDoc(participant, { ...sample, score: 500 }));
    await assertFails(setDoc(participant, { ...sample, roundStartedAt: 'previous' }));
    await assertSucceeds(setDoc(participant, sample));
    await assertFails(setDoc(participant, sample));
    await assertSucceeds(setDoc(participant, { ...sample, finished: true }));
    await assertFails(setDoc(participant, sample));
    const log = doc(participant.firestore, 'session_logs/test_' + startedAt);
    const data = { studentId: 'test', roundStartedAt: startedAt, score: 12, wpm: 12, accuracy: 100 };
    await assertSucceeds(setDoc(log, data));
    await assertFails(setDoc(log, data));
});
