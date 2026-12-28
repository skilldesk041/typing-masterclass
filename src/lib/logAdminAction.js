import { addDoc, collection } from 'firebase/firestore';
import { db } from './firebase';
import { AUDIT_CATEGORIES, AUDIT_SEVERITY, createAuditRecord } from './auditLogger';

/**
 * Safely persists a sanitized audit entry into `adminLogs`.
 * Never throws so primary user mutations are never blocked by telemetry failures.
 */
export async function logAdminAction({
  user,
  userData,
  action,
  category = AUDIT_CATEGORIES.SETTINGS,
  targetType = 'generic',
  targetId = '',
  severity = AUDIT_SEVERITY.LOW,
  metadata = {},
}) {
  try {
    const instituteId = userData?.instituteId || '';
    if (!instituteId || !action) return false;
    const entry = createAuditRecord({
      actorId: user?.uid || userData?.uid || 'admin',
      actorName: userData?.name || user?.displayName || user?.email || 'Administrator',
      actorRole: userData?.role || 'admin',
      instituteId,
      action,
      category,
      targetType,
      targetId,
      severity,
      metadata,
    });
    await addDoc(collection(db, 'adminLogs'), entry);
    return true;
  } catch (err) {
    console.warn('Audit log write skipped:', err?.code || err?.message);
    return false;
  }
}
