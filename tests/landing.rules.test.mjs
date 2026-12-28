import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

for (const file of ['firestore.rules', 'firestore.spark.rules']) {
  test(file + ' isolates drafts and protects publishing', async (t) => {
    const rules = readFileSync(file, 'utf8');
    const env = await initializeTestEnvironment({
      projectId: 'demo-ztypers',
      firestore: { host: '127.0.0.1', port: 8080, rules },
    });
    t.after(() => env.cleanup());
    const uid = file.includes('spark')
      ? rules.match(/function staff\(\)[^']*'([^']+)'/)[1]
      : 'editor';
    const admin = env
      .authenticatedContext(uid, { role: 'superadmin' })
      .firestore();
    const guest = env.unauthenticatedContext().firestore();
    const member = env
      .authenticatedContext('student', { role: 'student' })
      .firestore();
    const ref = (db, id) => doc(db, 'settings', 'home', 'versions', id);
    const payload = { json: '{}', updatedAt: serverTimestamp() };
    for (const id of ['draft', 'previous']) {
      await assertSucceeds(setDoc(ref(admin, id), { ...payload, by: uid }));
      await assertFails(getDoc(ref(guest, id)));
      await assertFails(getDoc(ref(member, id)));
    }
    await assertSucceeds(setDoc(ref(admin, 'published'), payload));
    await assertSucceeds(getDoc(ref(guest, 'published')));
    await assertFails(setDoc(ref(admin, 'published'), { ...payload, by: uid }));
    await assertFails(setDoc(ref(member, 'published'), payload));
    await assertFails(setDoc(ref(guest, 'published'), payload));
  });
}
