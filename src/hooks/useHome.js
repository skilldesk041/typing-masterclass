import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { defaults, parseHome, trackHome } from '../lib/homeContent';
import { resolveDeadlineMs, toEpochMilliseconds } from '../lib/serverTimer';
import { useCompetitionClock } from './useCompetitionClock';

const winners = query(
  collection(db, 'winners'),
  where('winnerPublished', '==', true),
);
const events = query(
  collection(db, 'events'),
  where('published', '==', true),
  where('visibility', '==', 'public'),
);
const metrics = {
  'Public student profiles': collection(db, 'public_students'),
  'Published wins': winners,
  'Public events': events,
  'Completed competitions': query(
    collection(db, 'competitions'),
    where('status', '==', 'ended'),
  ),
};
let cache,
  expires = 0;
function readPublic() {
  if (expires > Date.now()) return cache;
  expires = Date.now() + 180000;
  cache = Promise.all(
    Object.entries(metrics).map(async ([key, q]) => {
      try {
        return [key, (await getCountFromServer(q)).data().count];
      } catch {
        return null;
      }
    }),
  ).then((rows) => rows.filter(Boolean));
  return cache;
}
const list = (s) => s.docs.map((d) => ({ ...d.data(), id: d.id }));
export default function useHome() {
  const [content, setContent] = useState(defaults);
  const [stats, setStats] = useState([]);
  const [wins, setWins] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [items, setItems] = useState([]);
  const { now, ready } = useCompetitionClock('home', 'scheduled');
  const [time, setTime] = useState(Date.now);
  useEffect(() => {
    const tick = () => setTime(now());
    const timer = setInterval(tick, 15000);
    const first = setTimeout(tick, 0);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [now, ready]);
  useEffect(() => {
    let active = true;
    const off = onSnapshot(
      doc(db, 'settings', 'home', 'versions', 'published'),
      (snap) => {
        try {
          setContent(parseHome(snap.data()?.json || '{}'));
        } catch {
          setContent(defaults);
        }
      },
      () => {},
    );
    const stop = onSnapshot(
      query(
        collection(db, 'competitions'),
        where('status', '==', 'active'),
        limit(10),
      ),
      (s) => setRounds(list(s)),
      () => setRounds([]),
    );
    const timer = setTimeout(() => {
      trackHome('homepage_viewed');
      readPublic().then((rows) => {
        if (active) setStats(rows);
      });
      getDocs(query(winners, limit(5)))
        .then((s) => {
          if (active) setWins(list(s));
        })
        .catch(() => {});
      getDocs(query(events, limit(60)))
        .then((s) => {
          if (active) setItems(list(s));
        })
        .catch(() => {});
    }, 100);
    return () => {
      active = false;
      off();
      stop();
      clearTimeout(timer);
    };
  }, []);
  const live =
    ready &&
    rounds.find(
      (r) =>
        !['batch', 'students'].includes(r.targetMode) &&
        r.visibility !== 'private' &&
        r.published !== false &&
        toEpochMilliseconds(r.startTime) > 0 &&
        toEpochMilliseconds(r.startTime) <= time &&
        resolveDeadlineMs(r.startTime, r.duration, r.endsAt) > time,
    );
  const today = new Date(time).toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Kolkata',
  });
  const upcoming = items.filter(
    (e) =>
      !e.deleted &&
      !e.deletedAt &&
      !e.isDeleted &&
      [
        'published',
        'registration_open',
        'registration_closed',
        'scheduled',
        'live',
      ].includes(e.status || 'published') &&
      (e.endDate || e.eventDate) >= today,
  );
  return { content, stats, wins, live, time, upcoming };
}
