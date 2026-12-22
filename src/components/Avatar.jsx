import { useState } from 'react';

const BG_COLORS = ['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf', 'bbf7d0'];

/**
 * Deterministic random illustrated avatar powered by DiceBear SVG API
 * with automatic fallback to crisp initials if offline/blocked.
 */
export default function Avatar({ name = 'Student', seed = '', size = 36, style = {}, rounded = '50%', border = '1px solid var(--bg-glass-border)' }) {
    const [failed, setFailed] = useState(false);
    const key = encodeURIComponent(String(seed || name || 'student').trim());
    const bg = BG_COLORS[Math.abs([...String(seed || name)].reduce((a, c) => a + c.charCodeAt(0), 0)) % BG_COLORS.length];
    const url = `https://api.dicebear.com/9.x/adventurer-neutral/svg?seed=${key}&backgroundColor=${bg}`;
    const initial = (String(name || 'S').trim()[0] || 'S').toUpperCase();

    if (failed) {
        return (
            <span style={{
                width: size,
                height: size,
                borderRadius: rounded,
                background: 'var(--bg-input)',
                color: 'var(--accent-primary)',
                border,
                fontSize: Math.max(11, Math.round(size * 0.4)),
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                ...style,
            }}>
                {initial}
            </span>
        );
    }

    return (
        <img
            src={url}
            alt={name}
            width={size}
            height={size}
            loading="lazy"
            onError={() => setFailed(true)}
            style={{
                width: size,
                height: size,
                borderRadius: rounded,
                objectFit: 'cover',
                border,
                flexShrink: 0,
                background: 'var(--bg-input)',
                ...style,
            }}
        />
    );
}
