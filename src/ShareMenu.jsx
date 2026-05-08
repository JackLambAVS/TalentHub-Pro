import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import './ShareMenu.css';

const CLOUDFRONT = 'https://d3iap1os5v86hp.cloudfront.net';
const candidateLink = (id) => `${CLOUDFRONT}/candidates/${id}`;

function buildMailto(c) {
  const subject = `Candidate Profile — ${c.name || 'Unknown'}${c.title ? `, ${c.title}` : ''}`;

  const skills = (c.skills || []).slice(0, 8).map(s => `  • ${s}`).join('\n');

  const body = [
    `Hi,`,
    ``,
    `Please find below a candidate profile for your review:`,
    ``,
    `────────────────────────────────────`,
    `${c.name || ''}${c.title ? ` | ${c.title}` : ''}`,
    `────────────────────────────────────`,
    ``,
    `Experience: ${c.experience != null ? `${c.experience} year${c.experience === 1 ? '' : 's'}` : 'N/A'}`,
    c.location ? `Location:   ${c.location}` : null,
    ``,
    skills ? `TOP SKILLS\n${skills}` : null,
    ``,
    c.summary ? `SUMMARY\n${c.summary}` : null,
    ``,
    (c.email || c.phone) ? `CONTACT` : null,
    c.email  ? `Email: ${c.email}` : null,
    c.phone  ? `Phone: ${c.phone}` : null,
    ``,
    `────────────────────────────────────`,
    `Resume available in TalentHub Pro (internal access required).`,
    `${CLOUDFRONT}/candidates`,
  ]
    .filter(line => line !== null)
    .join('\n');

  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildProfileText(c) {
  const skillList = (c.skills || []).join(', ');
  return [
    `${c.name || ''}${c.title ? ` — ${c.title}` : ''}`,
    [
      c.experience != null ? `${c.experience} yr${c.experience === 1 ? '' : 's'} experience` : null,
      c.location || null,
    ].filter(Boolean).join(' | '),
    ``,
    skillList ? `Skills: ${skillList}` : null,
    ``,
    c.summary || null,
    ``,
    [c.email, c.phone].filter(Boolean).join(' | ') || null,
    ``,
    `Resume available in TalentHub Pro: ${CLOUDFRONT}/candidates`,
  ]
    .filter(line => line !== null)
    .join('\n');
}

export default function ShareMenu({ candidate, size = 'card' }) {
  const [open, setOpen]     = useState(false);
  const [copied, setCopied] = useState(null); // 'link' | 'text'
  const [sheetStyle, setSheetStyle] = useState({});
  const btnRef   = useRef(null);
  const sheetRef = useRef(null);

  // Position the portal sheet relative to the button on open
  const calcPosition = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setSheetStyle({
      position: 'fixed',
      top:   rect.top + window.scrollY,
      right: window.innerWidth - rect.right,
      transform: 'translateY(-100%) translateY(-8px)',
    });
  };

  // Close on outside click — must check BOTH the button AND the portal sheet
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      const inBtn   = btnRef.current   && btnRef.current.contains(e.target);
      const inSheet = sheetRef.current && sheetRef.current.contains(e.target);
      if (!inBtn && !inSheet) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const copyToClipboard = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleToggle = (e) => {
    e.stopPropagation();
    calcPosition();
    setOpen(o => !o);
  };

  const handleEmail = (e) => {
    e.stopPropagation();
    window.location.href = buildMailto(candidate);
    setOpen(false);
  };

  const handleCopyLink = async (e) => {
    e.stopPropagation();
    await copyToClipboard(candidateLink(candidate.id), 'link');
  };

  const handleCopyText = async (e) => {
    e.stopPropagation();
    await copyToClipboard(buildProfileText(candidate), 'text');
  };

  const sheet = open ? ReactDOM.createPortal(
    <div
      ref={sheetRef}
      className="share-sheet"
      style={sheetStyle}
      onClick={e => e.stopPropagation()}
    >
      <p className="share-sheet__title">Share Profile</p>

      <button className="share-option" onClick={handleEmail}>
        <span className="share-option__icon share-option__icon--email">
          <i className="fas fa-envelope"></i>
        </span>
        <span className="share-option__body">
          <span className="share-option__label">Email</span>
          <span className="share-option__sub">Opens mail app, pre-filled</span>
        </span>
      </button>

      <button className="share-option" onClick={handleCopyLink}>
        <span className="share-option__icon share-option__icon--link">
          <i className="fas fa-link"></i>
        </span>
        <span className="share-option__body">
          <span className="share-option__label">
            {copied === 'link' ? '✓ Link copied!' : 'Copy Link'}
          </span>
          <span className="share-option__sub">Link to TalentHub Pro</span>
        </span>
      </button>

      <button className="share-option" onClick={handleCopyText}>
        <span className="share-option__icon share-option__icon--text">
          <i className="fas fa-clipboard"></i>
        </span>
        <span className="share-option__body">
          <span className="share-option__label">
            {copied === 'text' ? '✓ Copied!' : 'Copy Profile Text'}
          </span>
          <span className="share-option__sub">Paste into Teams, email, or Word</span>
        </span>
      </button>
    </div>,
    document.body
  ) : null;

  return (
    <div className={`share-wrap share-wrap--${size}`} ref={btnRef}>
      <button
        className={`share-btn share-btn--${size}`}
        onClick={handleToggle}
        title="Share candidate"
      >
        <i className="fas fa-share-alt"></i>
        {size === 'modal' && <span>Share</span>}
      </button>
      {sheet}
    </div>
  );
}
