import { useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';

const scanEventData = httpsCallable(functions, 'scanEventData');

export default function EventDataMaintenance() {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestInProgress = useRef(false);

  async function scan(cursor) {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setLoading(true);
    setError('');
    try {
      const response = await scanEventData(cursor ? { cursor } : {});
      setPage(response.data);
    } catch (failure) {
      setError(failure.message || 'The scan could not be completed.');
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="card" style={{ marginBlock: 20, padding: 20 }} aria-labelledby="event-maintenance-heading">
      <h2 id="event-maintenance-heading">Data Maintenance</h2>
      <p>Review registrations for invalid or missing event references.</p>
      <button type="button" className="btn btn-primary" disabled={loading} onClick={() => scan()}>
        {loading ? 'Scanning…' : 'Scan Ghost Data'}
      </button>
      {error && <p role="alert">{error}</p>}
      {page && (
        <>
          <p role="status">Scanned {page.scanned} registrations on this page. Found {page.findings.length} issues.</p>
          {page.findings.length > 0 && (
            <ul>
              {page.findings.map(finding => (
                <li key={finding.id}>
                  <strong>{finding.id}</strong> — {finding.reason}
                  {finding.eventId && <span> ({finding.eventId})</span>}
                </li>
              ))}
            </ul>
          )}
          {page.nextCursor && (
            <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => scan(page.nextCursor)}>
              Scan Next Page
            </button>
          )}
        </>
      )}
    </section>
  );
}
