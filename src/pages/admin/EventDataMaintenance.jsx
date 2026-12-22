import { useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';

const scanEventData = httpsCallable(functions, 'scanEventData');
const cleanVerifiedEventGhosts = httpsCallable(functions, 'cleanVerifiedEventGhosts');

export default function EventDataMaintenance() {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [reason, setReason] = useState('');
  const [cleaning, setCleaning] = useState(false);
  const requestInProgress = useRef(false);

  async function scan(cursor) {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setLoading(true);
    setError('');
    try {
      const response = await scanEventData(cursor ? { cursor } : {});
      setPage(response.data);
      setSelectedIds([]);
    } catch (failure) {
      setError(failure.message || 'The scan could not be completed.');
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  async function scanAll() {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setLoading(true);
    setError('');
    try {
      const findings = [];
      let cursor;
      let scanned = 0;
      let history = [];
      do {
        const response = await scanEventData(cursor ? { cursor } : {});
        findings.push(...response.data.findings);
        scanned += response.data.scanned;
        cursor = response.data.nextCursor;
        history = response.data.history;
      } while (cursor);
      setPage({ findings, scanned, nextCursor: null, history });
      setSelectedIds([]);
    } catch (failure) {
      setError(failure.message || 'The scan could not be completed.');
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  async function cleanSelected() {
    const eligible = page?.findings.filter(finding => selectedIds.includes(finding.id) && finding.reason === 'Referenced event is missing') || [];
    if (!eligible.length || !reason.trim()) return;
    const accepted = window.confirm(`Delete ${eligible.length} verified orphan registration(s)? These records refer to events that do not exist. Reason: ${reason.trim()}`);
    if (!accepted) return;
    setCleaning(true);
    setError('');
    try {
      let deletedCount = 0;
      for (let index = 0; index < eligible.length; index += 100) {
        const response = await cleanVerifiedEventGhosts({
          registrationIds: eligible.slice(index, index + 100).map(item => item.id),
          reason: reason.trim(),
        });
        deletedCount += response.data.deletedCount;
      }
      setReason('');
      setSelectedIds([]);
      await scan();
      if (deletedCount !== eligible.length) {
        setError(`Deleted ${deletedCount} record(s). Some selected records changed during cleanup and were kept.`);
      }
    } catch (failure) {
      setError(failure.message || 'Cleanup could not be completed.');
    } finally {
      setCleaning(false);
    }
  }

  return (
    <section className="card" style={{ marginBlock: 20, padding: 20 }} aria-labelledby="event-maintenance-heading">
      <h2 id="event-maintenance-heading">Data Maintenance</h2>
      <p>Review registrations for invalid or missing event references.</p>
      <button type="button" className="btn btn-primary" disabled={loading} onClick={() => scan()}>
        {loading ? 'Scanning…' : 'Scan Ghost Data'}
      </button>
      <button type="button" className="btn btn-secondary" disabled={loading} onClick={scanAll}>
        Scan All Ghost Data
      </button>
      {error && <p role="alert">{error}</p>}
      {page && (
        <>
          <p role="status">Scanned {page.scanned} registrations on this page. Found {page.findings.length} issues.</p>
          {page.findings.length > 0 && (
            <ul>
              {page.findings.map(finding => (
                <li key={finding.id}>
                  {finding.reason === 'Referenced event is missing' && (
                    <input type="checkbox" aria-label={`Select ${finding.id}`} checked={selectedIds.includes(finding.id)}
                      onChange={event => setSelectedIds(current => event.target.checked ? [...current, finding.id] : current.filter(id => id !== finding.id))} />
                  )}{' '}
                  <strong>{finding.id}</strong> — {finding.reason}
                  {finding.eventId && <span> ({finding.eventId})</span>}
                </li>
              ))}
            </ul>
          )}
          {page.findings.some(finding => finding.reason === 'Referenced event is missing') && (
            <button type="button" className="btn btn-secondary" disabled={cleaning}
              onClick={() => setSelectedIds(page.findings.filter(item => item.reason === 'Referenced event is missing').map(item => item.id))}>
              Select All Verified Ghost Data
            </button>
          )}
          {selectedIds.length > 0 && (
            <div>
              <label htmlFor="cleanup-reason">Cleanup reason</label>
              <input id="cleanup-reason" value={reason} maxLength={300} onChange={event => setReason(event.target.value)} />
              <p>{selectedIds.length} record(s) selected. Only registrations whose referenced event is confirmed missing can be deleted.</p>
              <button type="button" className="btn btn-danger" disabled={cleaning || !reason.trim()} onClick={cleanSelected}>
                {cleaning ? 'Cleaning…' : `Delete ${selectedIds.length} Selected`}
              </button>
            </div>
          )}
          <h3>Last Cleanup History</h3>
          {page.history?.length ? <ul>{page.history.map(item => <li key={item.id}>{item.timestamp} · {item.deletedCount} deleted · {item.reason}</li>)}</ul> : <p>No cleanup history.</p>}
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
