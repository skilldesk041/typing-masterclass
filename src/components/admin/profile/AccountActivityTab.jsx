import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { FiActivity, FiDownload, FiSearch } from 'react-icons/fi';
import { db } from '../../../lib/firebase';

export default function AccountActivityTab({ userData }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  const instituteId = userData?.instituteId || '';

  useEffect(() => {
    if (!instituteId) return undefined;
    let active = true;
    getDocs(query(collection(db, 'adminLogs'), where('instituteId', '==', instituteId), limit(150)))
      .then(snap => {
        if (!active) return;
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
        setLogs(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [instituteId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(l => {
      if (category !== 'ALL' && l.category !== category) return false;
      if (!q) return true;
      return `${l.action || ''} ${l.actorName || ''} ${l.category || ''} ${l.targetId || ''}`.toLowerCase().includes(q);
    });
  }, [logs, search, category]);

  const handleExportCsv = () => {
    const rows = [
      ['Timestamp', 'Action', 'Category', 'Actor', 'Severity', 'Target ID'].join(','),
      ...filtered.map(l =>
        [
          l.timestamp || '',
          l.action || '',
          l.category || '',
          (l.actorName || '').replace(/,/g, ' '),
          l.severity || '',
          l.targetId || '',
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `account-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="apc-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h2 className="apc-card-title">
            <FiActivity size={16} style={{ color: 'var(--adm-primary)' }} /> Activity &amp; Audit Logs
          </h2>
          <p className="apc-card-sub" style={{ marginBottom: 0 }}>
            Real immutable audit entries scoped to your institute.
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" disabled={filtered.length === 0} onClick={handleExportCsv}>
          <FiDownload size={13} /> Export CSV
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <div className="adm-search-box" style={{ flex: 1, minWidth: 200 }}>
          <FiSearch size={14} style={{ color: 'var(--adm-text-secondary)' }} />
          <input className="adm-search-input" placeholder="Search action, actor, target..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="apc-select" style={{ width: 160, minHeight: 36 }} value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter category">
          <option value="ALL">All Categories</option>
          <option value="AUTH">Auth</option>
          <option value="STUDENT">Student</option>
          <option value="COMPETITION">Competition</option>
          <option value="RESULT">Result</option>
          <option value="PAYMENT">Payment</option>
          <option value="SECURITY">Security</option>
          <option value="SETTINGS">Settings</option>
        </select>
      </div>

      {loading ? (
        <div style={{ fontSize: 13, color: 'var(--adm-text-secondary)' }}>Loading audit logs...</div>
      ) : filtered.length === 0 ? (
        <div style={{ fontSize: 13, color: 'var(--adm-text-secondary)', padding: '18px 0', textAlign: 'center' }}>
          No matching audit records found.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', minWidth: 640 }}>
            <thead>
              <tr>
                <th>Action</th>
                <th>Category</th>
                <th>Actor</th>
                <th>Severity</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 50).map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                  <td style={{ padding: '9px 8px', fontWeight: 600 }}>
                    {(l.action || 'Action').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </td>
                  <td style={{ padding: '9px 8px' }}>{l.category || '—'}</td>
                  <td style={{ padding: '9px 8px' }}>{l.actorName || 'Admin'}</td>
                  <td style={{ padding: '9px 8px' }}>
                    <span className={`adm-delta ${l.severity === 'HIGH' || l.severity === 'CRITICAL' ? 'down' : 'flat'}`}>
                      {l.severity || 'LOW'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>
                    {l.timestamp ? new Date(l.timestamp).toLocaleString('en-IN') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
