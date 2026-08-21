import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, setDoc, getDocs, deleteDoc, doc, onSnapshot, updateDoc, getDoc, query, where, deleteField, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { hashPasswordWeb } from '../../lib/crypto';
import {
    FiArrowLeft, FiUserPlus, FiTrash2, FiUsers, FiKey, FiCopy, FiCheck,
    FiEdit2, FiX, FiSave, FiLock, FiUnlock, FiAlertCircle, FiDownload,
    FiUpload, FiFilter, FiSearch, FiCheckSquare, FiSquare, FiChevronLeft, FiChevronRight,
    FiPhone, FiMail, FiRefreshCw, FiEye, FiEyeOff
} from 'react-icons/fi';

function DisableModal({ student, onConfirm, onClose }) {
    const [note, setNote] = useState('');
    const [status, setStatus] = useState('disabled');
    const [days, setDays] = useState('');
    return (
        <div className="modal-overlay">
            <div className="modal" style={{
                maxWidth: '480px',
                background: 'var(--bg-glass)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid var(--bg-glass-border)',
                borderRadius: 'var(--radius-xl, 20px)',
                boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
                padding: '28px',
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        🔒 Disable: {student.name}
                    </h3>
                    <button onClick={onClose} className="btn-icon" style={{
                        width: '36px', height: '36px', borderRadius: '50%',
                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    }}><FiX /></button>
                </div>

                <div className="form-group">
                    <label className="input-label">Status</label>
                    <select className="input" value={status} onChange={e => setStatus(e.target.value)}
                        style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }}>
                        <option value="disabled">Disabled</option>
                        <option value="suspended">Suspended</option>
                    </select>
                </div>

                <div className="form-group">
                    <label className="input-label">Reason / Note for Student</label>
                    <textarea className="input" rows={3} value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder="e.g. Misbehaviour during competition. Contact admin to re-enable."
                        style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                </div>

                <div className="form-group">
                    <label className="input-label">Auto Re-enable After (days, optional)</label>
                    <input type="number" className="input" min={1} max={365}
                        value={days} onChange={e => setDays(e.target.value)}
                        placeholder="e.g. 7 (leave blank for permanent)"
                        style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <button onClick={() => onConfirm({ status, note, days: days ? Number(days) : null })}
                        className="btn btn-danger" style={{ flex: 1, padding: '12px' }}>
                        <FiLock size={14} /> Disable Account
                    </button>
                    <button onClick={onClose} className="btn btn-secondary" style={{ padding: '12px' }}>Cancel</button>
                </div>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const map = {
        active: { bg: 'rgba(16,185,129,0.1)', color: '#10b981', border: 'rgba(16,185,129,0.3)', label: '✓ Active' },
        disabled: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'rgba(239,68,68,0.3)', label: '🔒 Disabled' },
        suspended: { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: 'rgba(245,158,11,0.3)', label: '⏸ Suspended' },
    };
    const s = map[status] || map.active;
    return (
        <span style={{
            padding: '3px 10px', borderRadius: 'var(--radius-full)', fontSize: '11px',
            fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`,
        }}>{s.label}</span>
    );
}

export default function StudentManager() {
    const navigate = useNavigate();
    const { userData } = useAuth();
    const [students, setStudents] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);

    // Add Modal State
    const [showAddForm, setShowAddForm] = useState(false);
    const [addForm, setAddForm] = useState({
        name: '',
        studentId: '',
        phone: '',
        email: '',
        password: '',
        batch: '',
        status: 'active',
    });

    // Edit Modal State
    const [editingStudent, setEditingStudent] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        studentId: '',
        phone: '',
        email: '',
        newPassword: '',
        batch: '',
        status: 'active',
    });

    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [disableTarget, setDisableTarget] = useState(null);
    const [actionMsg, setActionMsg] = useState('');

    // Filters & Search & Selection
    const [searchQ, setSearchQ] = useState('');
    const [batchFilter, setBatchFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [csvUploading, setCsvUploading] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 20;

    const instituteId = userData?.instituteId || userData?.uid || 'default';

    // 1. Subscribe to Students & Batches with fallback
    useEffect(() => {
        let q = query(collection(db, 'students'), where('instituteId', '==', instituteId));
        let unsub1 = onSnapshot(q, (snap) => {
            let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            if (list.length === 0 && instituteId !== 'default') {
                // If no students with instituteId, try querying general students
                getDocs(collection(db, 'students')).then(allSnap => {
                    const fallbackList = allSnap.docs.map(d => ({ id: d.id, ...d.data() }))
                        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                    setStudents(fallbackList);
                    setLoading(false);
                }).catch(() => setLoading(false));
            } else {
                list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                setStudents(list);
                setLoading(false);
            }
        }, (err) => {
            console.error('Student listener error:', err);
            // Fallback load
            getDocs(collection(db, 'students')).then(snap => {
                setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
                setLoading(false);
            }).catch(() => setLoading(false));
        });

        const qBatches = query(collection(db, 'batches'), where('instituteId', '==', instituteId));
        const unsub2 = onSnapshot(qBatches, (snap) => {
            setBatches(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }, () => {
            getDocs(collection(db, 'batches')).then(snap => {
                setBatches(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            }).catch(() => {});
        });

        return () => { unsub1(); unsub2(); };
    }, [instituteId]);

    const generateId = async () => {
        const prefix = 'ZT';
        const existingIds = students.map(s => s.studentId || s.id);
        let attempts = 0;
        while (attempts < 30) {
            const num = String(Math.floor(1000 + Math.random() * 9000));
            const candidate = `${prefix}${num}`;
            if (!existingIds.includes(candidate)) {
                return candidate;
            }
            attempts++;
        }
        return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
    };

    const generatePassword = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
        let p = '';
        for (let i = 0; i < 6; i++) p += chars[Math.floor(Math.random() * chars.length)];
        return p;
    };

    // Open Add Student Form
    const openAddModal = async () => {
        const newId = await generateId();
        const pwd = generatePassword();
        setAddForm({
            name: '',
            studentId: newId,
            phone: '',
            email: '',
            password: pwd,
            batch: batches[0]?.name || 'General',
            status: 'active',
        });
        setShowAddForm(true);
    };

    // Handle Create / Add Student
    const handleAdd = async (e) => {
        e.preventDefault();
        if (!addForm.name.trim()) {
            alert('Please enter student full name.');
            return;
        }

        setSaving(true);
        try {
            const sid = (addForm.studentId.trim() || await generateId()).toUpperCase();
            const rawPwd = addForm.password.trim() || generatePassword();

            // Duplicate Check
            const existingDoc = await getDoc(doc(db, 'students', sid));
            if (existingDoc.exists()) {
                alert(`Student ID "${sid}" is already taken. Please choose or generate another ID.`);
                setSaving(false);
                return;
            }

            const { hash, salt } = await hashPasswordWeb(rawPwd);

            const newRecord = {
                name: addForm.name.trim(),
                studentId: sid,
                phone: addForm.phone.trim() || '',
                email: addForm.email.trim() || '',
                batch: addForm.batch || 'General',
                passwordHash: hash,
                passwordSalt: salt,
                bestWPM: 0,
                totalCompetitions: 0,
                status: addForm.status || 'active',
                badges: ['first_login'],
                instituteId,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            await setDoc(doc(db, 'students', sid), newRecord);

            // Update local state immediately for instant feedback
            setStudents(prev => [ { id: sid, ...newRecord }, ...prev.filter(s => s.id !== sid) ]);
            setShowAddForm(false);
            setActionMsg(`✓ Student ${addForm.name} (ID: ${sid}) added successfully!`);
            setTimeout(() => setActionMsg(''), 4000);
        } catch (err) {
            console.error('Error adding student:', err);
            alert('Error adding student: ' + err.message);
        }
        setSaving(false);
    };

    // Open Edit Student Modal
    const openEditModal = (student) => {
        setEditingStudent(student);
        setEditForm({
            name: student.name || '',
            studentId: student.studentId || student.id || '',
            phone: student.phone || '',
            email: student.email || '',
            newPassword: '',
            batch: student.batch || 'General',
            status: student.status || 'active',
        });
    };

    // Handle Save Edit Student
    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editingStudent || !editForm.name.trim()) return;

        setSaving(true);
        try {
            const oldId = editingStudent.id;
            const newId = (editForm.studentId.trim() || oldId).toUpperCase();

            const updates = {
                name: editForm.name.trim(),
                phone: editForm.phone.trim() || '',
                email: editForm.email.trim() || '',
                batch: editForm.batch || 'General',
                status: editForm.status || 'active',
                updatedAt: new Date().toISOString(),
            };

            // If password was updated
            if (editForm.newPassword.trim()) {
                const { hash, salt } = await hashPasswordWeb(editForm.newPassword.trim());
                updates.passwordHash = hash;
                updates.passwordSalt = salt;
            }

            if (newId !== oldId) {
                // Check if new ID already exists
                const checkDoc = await getDoc(doc(db, 'students', newId));
                if (checkDoc.exists() && newId !== oldId) {
                    alert(`Student ID "${newId}" already exists. Cannot rename.`);
                    setSaving(false);
                    return;
                }

                // Create new doc with migrated data and delete old doc
                const oldDoc = await getDoc(doc(db, 'students', oldId));
                const oldData = oldDoc.exists() ? oldDoc.data() : {};
                await setDoc(doc(db, 'students', newId), {
                    ...oldData,
                    ...updates,
                    studentId: newId,
                });
                await deleteDoc(doc(db, 'students', oldId));
            } else {
                await updateDoc(doc(db, 'students', oldId), updates);
            }

            // Refresh local state immediately
            setStudents(prev => prev.map(s => s.id === oldId ? { ...s, id: newId, ...updates, studentId: newId } : s));
            setEditingStudent(null);
            setActionMsg(`✓ Student ${editForm.name} updated successfully!`);
            setTimeout(() => setActionMsg(''), 4000);
        } catch (err) {
            console.error('Error updating student:', err);
            alert('Error updating student: ' + err.message);
        }
        setSaving(false);
    };

    // Handle Delete Student
    const handleDelete = async (id) => {
        if (!window.confirm(`Are you sure you want to delete student ${id}? This action cannot be undone.`)) return;
        try {
            await deleteDoc(doc(db, 'students', id));
            setStudents(prev => prev.filter(s => s.id !== id));
            setActionMsg('✓ Student deleted successfully.');
            setTimeout(() => setActionMsg(''), 3000);
        } catch (err) {
            console.error('Error deleting student:', err);
            alert('Error deleting student: ' + err.message);
        }
    };

    const handleDisable = async ({ status, note, days }) => {
        if (!disableTarget) return;
        const update = {
            status,
            disableNote: note,
            disabledAt: new Date().toISOString(),
        };
        if (days) {
            const until = new Date();
            until.setDate(until.getDate() + days);
            update.disableUntil = until.toISOString();
        } else {
            update.disableUntil = null;
        }
        try {
            await updateDoc(doc(db, 'students', disableTarget.id), update);
            setStudents(prev => prev.map(s => s.id === disableTarget.id ? { ...s, ...update } : s));
        } catch (err) { alert('Error: ' + err.message); }
        setDisableTarget(null);
    };

    const handleEnable = async (s) => {
        try {
            await updateDoc(doc(db, 'students', s.id), {
                status: 'active', disableNote: '', disabledAt: null, disableUntil: null,
            });
            setStudents(prev => prev.map(item => item.id === s.id ? { ...item, status: 'active' } : item));
        } catch (err) { alert('Error: ' + err.message); }
    };

    // Bulk Selection Actions
    const handleSelectAll = () => {
        if (selectedStudentIds.length === paginatedStudents.length) {
            setSelectedStudentIds([]);
        } else {
            setSelectedStudentIds(paginatedStudents.map(s => s.id));
        }
    };

    const toggleSelectStudent = (id) => {
        setSelectedStudentIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleBulkDisable = async () => {
        if (selectedStudentIds.length === 0) return;
        if (!window.confirm(`Disable ${selectedStudentIds.length} selected students?`)) return;
        try {
            for (const id of selectedStudentIds) {
                await updateDoc(doc(db, 'students', id), { status: 'disabled' });
            }
            setStudents(prev => prev.map(s => selectedStudentIds.includes(s.id) ? { ...s, status: 'disabled' } : s));
            setSelectedStudentIds([]);
        } catch (err) { alert(err.message); }
    };

    const handleBulkActivate = async () => {
        if (selectedStudentIds.length === 0) return;
        try {
            for (const id of selectedStudentIds) {
                await updateDoc(doc(db, 'students', id), { status: 'active', disableNote: '', disabledAt: null });
            }
            setStudents(prev => prev.map(s => selectedStudentIds.includes(s.id) ? { ...s, status: 'active' } : s));
            setSelectedStudentIds([]);
        } catch (err) { alert(err.message); }
    };

    const handleBulkDelete = async () => {
        if (selectedStudentIds.length === 0) return;
        if (!window.confirm(`Permanently delete ${selectedStudentIds.length} selected students? This cannot be undone.`)) return;
        try {
            for (const id of selectedStudentIds) {
                await deleteDoc(doc(db, 'students', id));
            }
            setStudents(prev => prev.filter(s => !selectedStudentIds.includes(s.id)));
            setSelectedStudentIds([]);
        } catch (err) { alert(err.message); }
    };

    // Filter & Search Logic
    const filtered = useMemo(() => {
        return students.filter(s => {
            const queryText = searchQ.toLowerCase().trim();
            const matchesSearch = !queryText ||
                (s.name || '').toLowerCase().includes(queryText) ||
                (s.studentId || s.id || '').toLowerCase().includes(queryText) ||
                (s.phone || '').toLowerCase().includes(queryText) ||
                (s.email || '').toLowerCase().includes(queryText);

            const matchesBatch = batchFilter === 'all' || s.batch === batchFilter;
            const matchesStatus = statusFilter === 'all' || s.status === statusFilter;

            return matchesSearch && matchesBatch && matchesStatus;
        });
    }, [students, searchQ, batchFilter, statusFilter]);

    const totalPages = Math.ceil(filtered.length / pageSize) || 1;
    const paginatedStudents = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, currentPage]);

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1200px' }}>
            {/* Header */}
            <div className="page-header" style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                        <button onClick={() => navigate('/admin')} className="btn btn-secondary btn-sm" style={{ marginBottom: '8px' }}>
                            <FiArrowLeft /> Back to Admin
                        </button>
                        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <FiUsers /> Student Management
                        </h1>
                        <p className="page-subtitle">Add, edit, assign batches, and manage official student credentials</p>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button onClick={openAddModal} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FiUserPlus /> + Add Student
                        </button>
                    </div>
                </div>
            </div>

            {/* Notification Banner */}
            {actionMsg && (
                <div style={{
                    padding: '12px 18px', background: 'rgba(16,185,129,0.15)', border: '1px solid var(--accent-success)',
                    color: 'var(--accent-success)', borderRadius: 'var(--radius-md)', marginBottom: '18px',
                    fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                    <FiCheck /> {actionMsg}
                </div>
            )}

            {/* Quick Stats Grid */}
            <div className="grid-4" style={{ marginBottom: '24px' }}>
                {[
                    { label: 'Total Students', value: students.length, icon: '👥', color: 'var(--accent-primary)' },
                    { label: 'Active Students', value: students.filter(s => s.status === 'active' || !s.status).length, icon: '✓', color: '#10b981' },
                    { label: 'Disabled / Suspended', value: students.filter(s => s.status === 'disabled' || s.status === 'suspended').length, icon: '🔒', color: '#ef4444' },
                    { label: 'Batches', value: batches.length, icon: '📚', color: '#f59e0b' },
                ].map((s, i) => (
                    <div key={i} className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ fontSize: '24px' }}>{s.icon}</div>
                        <div>
                            <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: s.color }}>{s.value}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>{s.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters Bar */}
            <div className="glass-card" style={{ marginBottom: '16px', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
                    <FiSearch style={{ color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        className="input"
                        placeholder="Search by Name, Student ID, Phone, Email..."
                        value={searchQ}
                        onChange={e => { setSearchQ(e.target.value); setCurrentPage(1); }}
                        style={{ border: 'none', background: 'transparent' }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <select
                        className="input"
                        style={{ padding: '6px 12px', fontSize: '12px', minWidth: '140px' }}
                        value={batchFilter}
                        onChange={e => { setBatchFilter(e.target.value); setCurrentPage(1); }}
                    >
                        <option value="all">All Batches</option>
                        {batches.map(b => (
                            <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                    </select>

                    <select
                        className="input"
                        style={{ padding: '6px 12px', fontSize: '12px', minWidth: '130px' }}
                        value={statusFilter}
                        onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                    >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                        <option value="suspended">Suspended</option>
                    </select>
                </div>
            </div>

            {/* Bulk Actions Floating Bar */}
            {selectedStudentIds.length > 0 && (
                <div style={{
                    padding: '12px 20px', background: 'var(--bg-glass)', border: '1px solid var(--accent-primary)',
                    borderRadius: 'var(--radius-lg)', marginBottom: '16px', display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', flexWrap: 'wrap', gap: '10px'
                }}>
                    <span style={{ fontSize: '13px', fontWeight: 700 }}>
                        Selected: <span style={{ color: 'var(--accent-primary)' }}>{selectedStudentIds.length}</span> students
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={handleBulkActivate} className="btn btn-sm btn-primary">✓ Activate Selected</button>
                        <button onClick={handleBulkDisable} className="btn btn-sm btn-secondary">🔒 Disable Selected</button>
                        <button onClick={handleBulkDelete} className="btn btn-sm btn-danger">🗑️ Delete Selected</button>
                    </div>
                </div>
            )}

            {/* Students Table */}
            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                {loading ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading student records...</div>
                ) : filtered.length === 0 ? (
                    <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                        <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔍</div>
                        No students found matching your search.
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '40px', textAlign: 'center' }}>
                                        <button onClick={handleSelectAll} className="btn-icon" style={{ border: 'none', background: 'transparent' }}>
                                            {selectedStudentIds.length === paginatedStudents.length ? <FiCheckSquare /> : <FiSquare />}
                                        </button>
                                    </th>
                                    <th>Student</th>
                                    <th>Student ID</th>
                                    <th>Contact</th>
                                    <th>Batch</th>
                                    <th>Best Speed</th>
                                    <th>Status</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedStudents.map(s => (
                                    <tr key={s.id}>
                                        <td style={{ textAlign: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedStudentIds.includes(s.id)}
                                                onChange={() => toggleSelectStudent(s.id)}
                                            />
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '13px' }}>
                                                    {s.name?.[0]?.toUpperCase() || '?'}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 700 }}>{s.name}</div>
                                                    {s.email && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.email}</div>}
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontSize: '12px', fontWeight: 800 }}>
                                            {s.studentId || s.id}
                                        </td>
                                        <td style={{ fontSize: '12px' }}>
                                            {s.phone || '—'}
                                        </td>
                                        <td style={{ fontSize: '12px', fontWeight: 600 }}>
                                            <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-input)' }}>
                                                {s.batch || 'General'}
                                            </span>
                                        </td>
                                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                                            {s.bestWPM || s.wpm || 0} WPM
                                        </td>
                                        <td>
                                            <StatusBadge status={s.status} />
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                                                <button onClick={() => openEditModal(s)} className="btn btn-sm btn-primary" title="Edit Student">
                                                    <FiEdit2 size={13} /> Edit
                                                </button>
                                                {s.status === 'disabled' ? (
                                                    <button onClick={() => handleEnable(s)} className="btn btn-sm btn-secondary" title="Enable">
                                                        <FiUnlock size={13} />
                                                    </button>
                                                ) : (
                                                    <button onClick={() => setDisableTarget(s)} className="btn btn-sm btn-secondary" title="Disable">
                                                        <FiLock size={13} />
                                                    </button>
                                                )}
                                                <button onClick={() => handleDelete(s.id)} className="btn btn-sm btn-danger" title="Delete">
                                                    <FiTrash2 size={13} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{ padding: '12px 20px', borderTop: '1px solid var(--bg-glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            Page {currentPage} of {totalPages} ({filtered.length} total students)
                        </span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                disabled={currentPage === 1}
                                className="btn btn-sm btn-secondary"
                            >
                                <FiChevronLeft /> Prev
                            </button>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="btn btn-sm btn-secondary"
                            >
                                Next <FiChevronRight />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ════════════════════ ADD STUDENT MODAL ════════════════════ */}
            {showAddForm && (
                <div className="modal-overlay" onClick={() => setShowAddForm(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{
                        maxWidth: '540px', width: '100%',
                        background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                        border: '1px solid var(--bg-glass-border)', borderRadius: '20px',
                        padding: '28px', boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', margin: 0 }}>
                                👤 Add New Student
                            </h2>
                            <button onClick={() => setShowAddForm(false)} className="btn-icon"><FiX size={18} /></button>
                        </div>

                        <form onSubmit={handleAdd}>
                            <div className="form-group">
                                <label className="input-label">Student Full Name *</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="e.g. Rahul Sharma"
                                    value={addForm.name}
                                    onChange={e => setAddForm(prev => ({ ...prev, name: e.target.value }))}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Student ID (Login Username) *</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <input
                                            type="text"
                                            className="input"
                                            value={addForm.studentId}
                                            onChange={e => setAddForm(prev => ({ ...prev, studentId: e.target.value.toUpperCase() }))}
                                            required
                                            style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                                        />
                                        <button
                                            type="button"
                                            onClick={async () => setAddForm(prev => ({ ...prev, studentId: `ZT${Math.floor(1000 + Math.random() * 9000)}` }))}
                                            className="btn btn-secondary btn-sm"
                                            title="Generate New ID"
                                        >
                                            <FiRefreshCw />
                                        </button>
                                    </div>
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Password *</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            className="input"
                                            value={addForm.password}
                                            onChange={e => setAddForm(prev => ({ ...prev, password: e.target.value }))}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(p => !p)}
                                            className="btn btn-secondary btn-sm"
                                        >
                                            {showPassword ? <FiEyeOff /> : <FiEye />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Phone Number (Optional)</label>
                                    <input
                                        type="tel"
                                        className="input"
                                        placeholder="e.g. 9876543210"
                                        value={addForm.phone}
                                        onChange={e => setAddForm(prev => ({ ...prev, phone: e.target.value }))}
                                    />
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Email (Optional)</label>
                                    <input
                                        type="email"
                                        className="input"
                                        placeholder="rahul@gmail.com"
                                        value={addForm.email}
                                        onChange={e => setAddForm(prev => ({ ...prev, email: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Assign Batch</label>
                                    <select
                                        className="input"
                                        value={addForm.batch}
                                        onChange={e => setAddForm(prev => ({ ...prev, batch: e.target.value }))}
                                    >
                                        <option value="General">General (Default)</option>
                                        {batches.map(b => (
                                            <option key={b.id} value={b.name}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Account Status</label>
                                    <select
                                        className="input"
                                        value={addForm.status}
                                        onChange={e => setAddForm(prev => ({ ...prev, status: e.target.value }))}
                                    >
                                        <option value="active">Active</option>
                                        <option value="disabled">Disabled</option>
                                        <option value="suspended">Suspended</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
                                <button type="button" onClick={() => setShowAddForm(false)} className="btn btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="btn btn-primary" style={{ minWidth: '140px' }}>
                                    {saving ? 'Creating...' : <><FiCheck /> Create Student</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ════════════════════ EDIT STUDENT MODAL ════════════════════ */}
            {editingStudent && (
                <div className="modal-overlay" onClick={() => setEditingStudent(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{
                        maxWidth: '540px', width: '100%',
                        background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                        border: '1px solid var(--bg-glass-border)', borderRadius: '20px',
                        padding: '28px', boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', margin: 0 }}>
                                ✏️ Edit Student: {editingStudent.name}
                            </h2>
                            <button onClick={() => setEditingStudent(null)} className="btn-icon"><FiX size={18} /></button>
                        </div>

                        <form onSubmit={handleSaveEdit}>
                            <div className="form-group">
                                <label className="input-label">Student Full Name *</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={editForm.name}
                                    onChange={e => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Student ID (Login ID)</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={editForm.studentId}
                                        onChange={e => setEditForm(prev => ({ ...prev, studentId: e.target.value.toUpperCase() }))}
                                        style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                                        required
                                    />
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Reset Password (Optional)</label>
                                    <input
                                        type="text"
                                        className="input"
                                        placeholder="Leave blank to keep same"
                                        value={editForm.newPassword}
                                        onChange={e => setEditForm(prev => ({ ...prev, newPassword: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Phone Number</label>
                                    <input
                                        type="tel"
                                        className="input"
                                        value={editForm.phone}
                                        onChange={e => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                                    />
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Email</label>
                                    <input
                                        type="email"
                                        className="input"
                                        value={editForm.email}
                                        onChange={e => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Batch</label>
                                    <select
                                        className="input"
                                        value={editForm.batch}
                                        onChange={e => setEditForm(prev => ({ ...prev, batch: e.target.value }))}
                                    >
                                        <option value="General">General (Default)</option>
                                        {batches.map(b => (
                                            <option key={b.id} value={b.name}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Account Status</label>
                                    <select
                                        className="input"
                                        value={editForm.status}
                                        onChange={e => setEditForm(prev => ({ ...prev, status: e.target.value }))}
                                    >
                                        <option value="active">Active</option>
                                        <option value="disabled">Disabled</option>
                                        <option value="suspended">Suspended</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
                                <button type="button" onClick={() => setEditingStudent(null)} className="btn btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="btn btn-primary" style={{ minWidth: '140px' }}>
                                    {saving ? 'Saving...' : <><FiSave /> Save Changes</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Disable Target Modal */}
            {disableTarget && (
                <DisableModal
                    student={disableTarget}
                    onConfirm={handleDisable}
                    onClose={() => setDisableTarget(null)}
                />
            )}
        </div>
    );
}
