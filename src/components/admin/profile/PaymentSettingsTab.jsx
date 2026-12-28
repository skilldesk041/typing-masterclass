import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, limit, query, setDoc } from 'firebase/firestore';
import { FiArrowRight, FiCheckCircle, FiCreditCard, FiEye, FiEyeOff, FiSave } from 'react-icons/fi';
import { db } from '../../../lib/firebase';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

const GATEWAYS = [
  { id: 'razorpay', label: 'Razorpay' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'cashfree', label: 'Cashfree' },
  { id: 'payu', label: 'PayU' },
];

export default function PaymentSettingsTab({ user, userData, updateInstitute }) {
  const instituteId = userData?.instituteId || '';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [payments, setPayments] = useState([]);

  const [form, setForm] = useState({
    activeGateway: 'razorpay',
    paymentMode: 'test',
    razorpayKeyId: '',
    razorpayKeySecret: '',
    razorpayWebhookSecret: '',
    stripePublicKey: '',
    stripeSecretKey: '',
    cashfreeAppId: '',
    cashfreeSecretKey: '',
    payuMerchantKey: '',
    payuMerchantSalt: '',
  });

  useEffect(() => {
    if (!instituteId) { setLoading(false); return; }
    Promise.all([
      getDoc(doc(db, 'institutes', instituteId, 'settings', 'payment')),
      getDocs(query(collection(db, 'institutes', instituteId, 'payments'), limit(30))),
    ]).then(([payDoc, paySnap]) => {
      if (payDoc.exists()) {
        const d = payDoc.data();
        setForm(prev => ({
          ...prev,
          activeGateway: d.activeGateway || 'razorpay',
          paymentMode: d.paymentMode || 'test',
          razorpayKeyId: d.razorpayKeyId || '',
          razorpayKeySecret: d.razorpayKeySecret || '',
          razorpayWebhookSecret: d.razorpayWebhookSecret || '',
          stripePublicKey: d.stripePublicKey || '',
          stripeSecretKey: d.stripeSecretKey || '',
          cashfreeAppId: d.cashfreeAppId || '',
          cashfreeSecretKey: d.cashfreeSecretKey || '',
          payuMerchantKey: d.payuMerchantKey || '',
          payuMerchantSalt: d.payuMerchantSalt || '',
        }));
      }
      const list = paySnap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setPayments(list);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [instituteId]);

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.activeGateway === 'razorpay' && !form.razorpayKeyId.trim()) {
      setMsg({ type: 'error', text: 'Razorpay Key ID is required.' }); return;
    }
    if (form.activeGateway === 'stripe' && !form.stripePublicKey.trim()) {
      setMsg({ type: 'error', text: 'Stripe Publishable Key is required.' }); return;
    }
    if (form.activeGateway === 'cashfree' && !form.cashfreeAppId.trim()) {
      setMsg({ type: 'error', text: 'Cashfree App ID is required.' }); return;
    }
    if (form.activeGateway === 'payu' && !form.payuMerchantKey.trim()) {
      setMsg({ type: 'error', text: 'PayU Merchant Key is required.' }); return;
    }

    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'institutes', instituteId, 'settings', 'payment'), {
        ...form,
        razorpayKeyId: form.razorpayKeyId.trim(),
        razorpayKeySecret: form.razorpayKeySecret.trim(),
        razorpayWebhookSecret: form.razorpayWebhookSecret.trim(),
        stripePublicKey: form.stripePublicKey.trim(),
        stripeSecretKey: form.stripeSecretKey.trim(),
        cashfreeAppId: form.cashfreeAppId.trim(),
        cashfreeSecretKey: form.cashfreeSecretKey.trim(),
        payuMerchantKey: form.payuMerchantKey.trim(),
        payuMerchantSalt: form.payuMerchantSalt.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      });

      const isConfigured =
        (form.activeGateway === 'razorpay' && Boolean(form.razorpayKeyId.trim())) ||
        (form.activeGateway === 'stripe' && Boolean(form.stripePublicKey.trim())) ||
        (form.activeGateway === 'cashfree' && Boolean(form.cashfreeAppId.trim())) ||
        (form.activeGateway === 'payu' && Boolean(form.payuMerchantKey.trim()));

      await updateInstitute({
        activeGateway: form.activeGateway,
        paymentMode: form.paymentMode,
        paymentConfigured: isConfigured,
        razorpayKeyId: form.activeGateway === 'razorpay' ? form.razorpayKeyId.trim() : '',
      });

      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.PAYMENT_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.PAYMENT,
        targetType: 'payment_settings',
        targetId: instituteId,
        severity: AUDIT_SEVERITY.HIGH,
        metadata: { gateway: form.activeGateway, mode: form.paymentMode },
      });

      setMsg({ type: 'success', text: 'Payment gateway configuration saved securely!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save payment settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={handleSave} className="apc-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 className="apc-card-title">
              <FiCreditCard size={16} style={{ color: 'var(--adm-primary)' }} /> Payment Gateway Settings
            </h2>
            <p className="apc-card-sub" style={{ marginBottom: 0 }}>
              Keys are stored strictly under owner-only Firestore rules. Never share secret keys.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowSecrets(s => !s)}>
              {showSecrets ? <FiEyeOff size={13} /> : <FiEye size={13} />} {showSecrets ? 'Hide Secrets' : 'Show Secrets'}
            </button>
            <Link to="/admin/finance" className="btn btn-sm btn-secondary">
              Finance Center <FiArrowRight size={12} />
            </Link>
          </div>
        </div>

        {msg.text && (
          <div className={`apc-msg ${msg.type}`}>
            <FiCheckCircle size={14} /> {msg.text}
          </div>
        )}

        {loading ? (
          <div style={{ fontSize: 13, color: 'var(--adm-text-secondary)' }}>Loading payment settings...</div>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {GATEWAYS.map(g => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => update('activeGateway', g.id)}
                  className={`btn btn-sm ${form.activeGateway === g.id ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {g.label}
                </button>
              ))}
              <select
                className="apc-select"
                style={{ width: 130, minHeight: 34, marginLeft: 'auto' }}
                value={form.paymentMode}
                onChange={e => update('paymentMode', e.target.value)}
                aria-label="Payment mode"
              >
                <option value="test">Test Mode</option>
                <option value="live">Live Mode</option>
              </select>
            </div>

            {form.activeGateway === 'razorpay' && (
              <div className="apc-form-grid">
                <div className="apc-field">
                  <label className="apc-label">Razorpay Key ID *</label>
                  <input className="apc-input" value={form.razorpayKeyId} onChange={e => update('razorpayKeyId', e.target.value)} placeholder="rzp_test_..." />
                </div>
                <div className="apc-field">
                  <label className="apc-label">Razorpay Key Secret</label>
                  <input type={showSecrets ? 'text' : 'password'} className="apc-input" value={form.razorpayKeySecret} onChange={e => update('razorpayKeySecret', e.target.value)} placeholder="••••••••" />
                </div>
                <div className="apc-field full">
                  <label className="apc-label">Webhook Secret</label>
                  <input type={showSecrets ? 'text' : 'password'} className="apc-input" value={form.razorpayWebhookSecret} onChange={e => update('razorpayWebhookSecret', e.target.value)} placeholder="Optional webhook secret" />
                </div>
              </div>
            )}

            {form.activeGateway === 'stripe' && (
              <div className="apc-form-grid">
                <div className="apc-field">
                  <label className="apc-label">Stripe Publishable Key *</label>
                  <input className="apc-input" value={form.stripePublicKey} onChange={e => update('stripePublicKey', e.target.value)} placeholder="pk_test_..." />
                </div>
                <div className="apc-field">
                  <label className="apc-label">Stripe Secret Key</label>
                  <input type={showSecrets ? 'text' : 'password'} className="apc-input" value={form.stripeSecretKey} onChange={e => update('stripeSecretKey', e.target.value)} placeholder="sk_test_..." />
                </div>
              </div>
            )}

            {form.activeGateway === 'cashfree' && (
              <div className="apc-form-grid">
                <div className="apc-field">
                  <label className="apc-label">Cashfree App ID *</label>
                  <input className="apc-input" value={form.cashfreeAppId} onChange={e => update('cashfreeAppId', e.target.value)} placeholder="App ID" />
                </div>
                <div className="apc-field">
                  <label className="apc-label">Cashfree Secret Key</label>
                  <input type={showSecrets ? 'text' : 'password'} className="apc-input" value={form.cashfreeSecretKey} onChange={e => update('cashfreeSecretKey', e.target.value)} placeholder="••••••••" />
                </div>
              </div>
            )}

            {form.activeGateway === 'payu' && (
              <div className="apc-form-grid">
                <div className="apc-field">
                  <label className="apc-label">PayU Merchant Key *</label>
                  <input className="apc-input" value={form.payuMerchantKey} onChange={e => update('payuMerchantKey', e.target.value)} placeholder="Merchant Key" />
                </div>
                <div className="apc-field">
                  <label className="apc-label">PayU Merchant Salt</label>
                  <input type={showSecrets ? 'text' : 'password'} className="apc-input" value={form.payuMerchantSalt} onChange={e => update('payuMerchantSalt', e.target.value)} placeholder="••••••••" />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-sm btn-primary" disabled={saving} style={{ marginTop: 16 }}>
              <FiSave size={13} /> {saving ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </>
        )}
      </form>

      {/* Real Transaction History */}
      <section className="apc-card">
        <h2 className="apc-card-title">Recent Payment Transactions</h2>
        <p className="apc-card-sub">Authoritative records from your institute payments collection</p>
        {payments.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)' }}>
            No payment transactions recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: 520 }}>
              <thead>
                <tr>
                  <th>Payment / Order ID</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                    <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)' }}>{p.paymentId || p.orderId || p.id}</td>
                    <td style={{ padding: '9px 8px', fontWeight: 600 }}>₹{Number(p.amount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '9px 8px' }}>
                      <span className={`adm-delta ${['paid', 'success', 'captured'].includes((p.status || '').toLowerCase()) ? 'up' : 'flat'}`}>
                        {p.status || 'pending'}
                      </span>
                    </td>
                    <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
