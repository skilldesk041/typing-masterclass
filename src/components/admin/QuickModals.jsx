import { useState } from 'react';
import { addDoc, collection, doc, writeBatch } from 'firebase/firestore';
import { FiX } from 'react-icons/fi';
import { db } from '../../lib/firebase';
import { hashPasswordWeb } from '../../lib/crypto';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../lib/auditLogger';
import { logAdminAction } from '../../lib/logAdminAction';

export function QuickAddStudentModal({
  open,
  onClose,
  onSaved,
  batches = [],
  existingStudents = [],
  user,
  userData,
}) {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [batch, setBatch] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const instituteId = userData?.instituteId || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const cleanId = studentId.trim();
    if (!cleanName || !cleanId) {
      setError('Student Name and Student ID are required.');
      return;
    }
    if (existingStudents.some(s => (s.studentId || '').toLowerCase() === cleanId.toLowerCase())) {
      setError(`Student ID "${cleanId}" already exists.`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        studentId: cleanId,
        email: email.trim(),
        phone: phone.trim(),
        batch: batch || '',
        status: 'Active',
        instituteId,
        createdAt: new Date().toISOString(),
        wpm: 0,
        accuracy: 0,
      };
      if (password.trim()) {
        payload.passwordHash = await hashPasswordWeb(password.trim());
      }

      const stuRef = doc(collection(db, 'students'));
      const wb = writeBatch(db);
      wb.set(stuRef, payload);
      wb.set(
        doc(db, 'public_students', stuRef.id),
        { name: payload.name, studentId: payload.studentId, wpm: 0, accuracy: 0 },
        { merge: true }
      );
      await wb.commit();

      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.STUDENT_CREATED,
        category: AUDIT_CATEGORIES.STUDENT,
        targetType: 'student',
        targetId: stuRef.id,
        severity: AUDIT_SEVERITY.LOW,
        metadata: { name: cleanName, studentId: cleanId, batch: payload.batch },
      });

      setName('');
      setStudentId('');
      setEmail('');
      setPhone('');
      setBatch('');
      setPassword('');
      onSaved?.(`Student "${cleanName}" added successfully.`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to add student.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Quick Add Student">
      <div className="adm-modal">
        <div className="adm-modal-head">
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Add New Student</h3>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close dialog">
            <FiX size={16} />
          </button>
        </div>

        {error && (
          <div style={{
            padding: '9px 12px',
            borderRadius: 8,
            background: 'rgba(220,38,38,0.1)',
            color: 'var(--adm-error)',
            fontSize: 12,
            marginBottom: 12,
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="adm-modal-grid">
            <div className="adm-field">
              <label htmlFor="qa-stu-name">Full Name *</label>
              <input id="qa-stu-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Rohit Kumar" required />
            </div>
            <div className="adm-field">
              <label htmlFor="qa-stu-id">Student ID *</label>
              <input id="qa-stu-id" value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="e.g. STU-101" required />
            </div>
          </div>

          <div className="adm-modal-grid">
            <div className="adm-field">
              <label htmlFor="qa-stu-email">Email</label>
              <input id="qa-stu-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="optional@email.com" />
            </div>
            <div className="adm-field">
              <label htmlFor="qa-stu-phone">Phone</label>
              <input id="qa-stu-phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="10-digit phone" />
            </div>
          </div>

          <div className="adm-modal-grid">
            <div className="adm-field">
              <label htmlFor="qa-stu-batch">Batch</label>
              <select id="qa-stu-batch" value={batch} onChange={e => setBatch(e.target.value)}>
                <option value="">Unassigned</option>
                {batches.map(b => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label htmlFor="qa-stu-pw">Login PIN / Password</label>
              <input id="qa-stu-pw" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Optional" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickCreateBatchModal({
  open,
  onClose,
  onSaved,
  user,
  userData,
}) {
  const [name, setName] = useState('');
  const [course, setCourse] = useState('English Typing');
  const [timing, setTiming] = useState('10:00 AM - 11:00 AM');
  const [teacher, setTeacher] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const instituteId = userData?.instituteId || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Batch name is required.');
      return;
    }

    setSaving(true);
    try {
      const ref = await addDoc(collection(db, 'batches'), {
        name: cleanName,
        course: course.trim() || 'English Typing',
        timing: timing.trim() || '',
        teacher: teacher.trim() || '',
        status: 'active',
        studentIds: [],
        instituteId,
        createdAt: new Date().toISOString(),
      });

      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.BATCH_CREATED,
        category: AUDIT_CATEGORIES.SETTINGS,
        targetType: 'batch',
        targetId: ref.id,
        severity: AUDIT_SEVERITY.LOW,
        metadata: { name: cleanName, course, timing },
      });

      setName('');
      setTeacher('');
      onSaved?.(`Batch "${cleanName}" created successfully.`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to create batch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Quick Create Batch">
      <div className="adm-modal">
        <div className="adm-modal-head">
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Create New Batch</h3>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close dialog">
            <FiX size={16} />
          </button>
        </div>

        {error && (
          <div style={{
            padding: '9px 12px',
            borderRadius: 8,
            background: 'rgba(220,38,38,0.1)',
            color: 'var(--adm-error)',
            fontSize: 12,
            marginBottom: 12,
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="adm-field">
            <label htmlFor="qa-bat-name">Batch Name *</label>
            <input id="qa-bat-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Morning Batch A" required />
          </div>

          <div className="adm-modal-grid">
            <div className="adm-field">
              <label htmlFor="qa-bat-course">Course</label>
              <input id="qa-bat-course" value={course} onChange={e => setCourse(e.target.value)} placeholder="English Typing" />
            </div>
            <div className="adm-field">
              <label htmlFor="qa-bat-timing">Timing</label>
              <input id="qa-bat-timing" value={timing} onChange={e => setTiming(e.target.value)} placeholder="10:00 AM - 11:00 AM" />
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor="qa-bat-teacher">Instructor / Teacher</label>
            <input id="qa-bat-teacher" value={teacher} onChange={e => setTeacher(e.target.value)} placeholder="Optional" />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
