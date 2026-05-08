import React, { useState, useEffect, useCallback } from 'react';
import './Candidates.css';
import ShareMenu from './ShareMenu';
import {
  MAX_EXPORT, fetchFullDetails, buildBulkText, buildBulkMailto
} from './exportUtils';

const API_URL = 'https://9phvhe1kj3.execute-api.us-east-1.amazonaws.com/prod';

// ── Component ─────────────────────────────────────────────────────────────────
function Candidates() {
  const [candidates, setCandidates]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchTerm, setSearchTerm]     = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [uploading, setUploading]       = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [searching, setSearching]       = useState(false);

  // Export mode
  const [exportMode, setExportMode]     = useState(false);
  const [selectedIds, setSelectedIds]   = useState(new Set());
  const [copyDone, setCopyDone]         = useState(false);

  useEffect(() => { fetchCandidates(); }, []);

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${API_URL}/api/candidates`);
      const data = await res.json();
      if (data.ok) setCandidates(data.candidates);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const searchCandidates = async () => {
    if (!searchTerm.trim()) { fetchCandidates(); return; }
    setSearching(true);
    try {
      const res  = await fetch(`${API_URL}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchTerm }),
      });
      const data = await res.json();
      if (Array.isArray(data)) setCandidates(data);
    } catch (e) { console.error(e); }
    finally { setSearching(false); }
  };

  const updateCandidateStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_URL}/api/candidate/${id}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setCandidates(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    } catch (e) { console.error(e); }
  };

  const handleFileUpload = async (e) => {
    e.stopPropagation(); e.preventDefault();
    const files = e.target.files;
    if (!files?.length || uploading) return;
    setUploading(true);
    setUploadProgress(`Uploading ${files.length} file(s)...`);
    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) formData.append('files', files[i], files[i].name);
      const res  = await fetch(`${API_URL}/api/upload`, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.ok) {
        setUploadProgress(`Done! ${data.queued} file(s) queued. Refreshing...`);
        e.target.value = '';
        setTimeout(() => { fetchCandidates(); setUploading(false); setUploadProgress(''); }, 2000);
      } else {
        setUploadProgress('Upload failed: ' + (data.message || 'Unknown error'));
        e.target.value = '';
        setTimeout(() => { setUploading(false); setUploadProgress(''); }, 3000);
      }
    } catch (err) {
      setUploadProgress('Upload failed. Please try again.');
      e.target.value = '';
      setTimeout(() => { setUploading(false); setUploadProgress(''); }, 3000);
    }
  };

  // ── Export mode helpers ───────────────────────────────────────────────────
  const enterExport = () => { setExportMode(true); setSelectedIds(new Set()); };
  const exitExport  = () => { setExportMode(false); setSelectedIds(new Set()); setCopyDone(false); };

  const toggleSelect = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); }
      else if (next.size < MAX_EXPORT) { next.add(id); }
      return next;
    });
  }, []);

  const selectedCandidates = candidates.filter(c => selectedIds.has(c.id));

  const [exporting, setExporting] = useState(false);

  // Fetch full details (with summary) for all selected before export
  const enrichSelected = async () => {
    setExporting(true);
    const full = await Promise.all(selectedCandidates.map(fetchFullDetails));
    setExporting(false);
    return full;
  };

  const handleExportEmail = async () => {
    if (!selectedCandidates.length) return;
    const full = await enrichSelected();
    window.location.href = buildBulkMailto(full);
  };

  const handleExportCopy = async () => {
    if (!selectedCandidates.length) return;
    const full = await enrichSelected();
    const text = buildBulkText(full);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    }
    setCopyDone(true);
    setTimeout(() => setCopyDone(false), 2500);
  };

  // ── Filter ────────────────────────────────────────────────────────────────
  const filteredCandidates = candidates.filter(c => {
    const matchSearch =
      (c.name  || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading candidates...</p>
      </div>
    );
  }

  return (
    <div className="candidates-page">

      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1>All Candidates ({candidates.length})</h1>
          <p>Manage and track all candidates in your database</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {!exportMode ? (
            <>
              <button className="btn btn-secondary" onClick={enterExport}>
                <i className="fas fa-file-export"></i> Export
              </button>
              <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                <i className="fas fa-upload"></i>
                {uploading ? 'Uploading...' : 'Upload Resumes'}
                <input
                  type="file" multiple accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileUpload} disabled={uploading}
                  style={{ display: 'none' }}
                />
              </label>
            </>
          ) : (
            <button className="btn btn-secondary" onClick={exitExport}>
              <i className="fas fa-times"></i> Cancel Export
            </button>
          )}
        </div>
      </div>

      {/* ── Export banner ── */}
      {exportMode && (
        <div className="export-banner">
          <div className="export-banner__left">
            <i className="fas fa-file-export"></i>
            <span className="export-banner__label">Export Mode</span>
            <span className="export-banner__count">
              {selectedIds.size} / {MAX_EXPORT} selected
            </span>
            {selectedIds.size === MAX_EXPORT && (
              <span className="export-banner__cap">Maximum reached</span>
            )}
          </div>
          <div className="export-banner__actions">
            <button
              className="export-action-btn export-action-btn--copy"
              onClick={handleExportCopy}
              disabled={!selectedIds.size || exporting}
            >
              <i className={`fas fa-${exporting ? 'spinner fa-spin' : copyDone ? 'check' : 'clipboard'}`}></i>
              {exporting ? 'Fetching...' : copyDone ? 'Copied!' : 'Copy All Profiles'}
            </button>
            <button
              className="export-action-btn export-action-btn--email"
              onClick={handleExportEmail}
              disabled={!selectedIds.size || exporting}
            >
              <i className="fas fa-envelope"></i>
              Email All
            </button>
          </div>
        </div>
      )}

      {uploadProgress && (
        <div className="upload-progress-bar">
          <i className="fas fa-spinner fa-spin"></i> {uploadProgress}
        </div>
      )}

      {/* ── Search / filter bar ── */}
      <div className="filters-bar">
        <div className="search-box">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Search by name, title, email, or skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchCandidates()}
          />
          <button onClick={searchCandidates} disabled={searching}
            className="btn btn-primary btn-sm" style={{ marginLeft: '0.5rem' }}>
            {searching ? 'Searching...' : 'Search'}
          </button>
          {searchTerm && (
            <button onClick={() => { setSearchTerm(''); fetchCandidates(); }}
              className="btn btn-secondary btn-sm" style={{ marginLeft: '0.5rem' }}>
              Clear
            </button>
          )}
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="form-control">
          <option value="all">All Status</option>
          <option value="new">New</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="rejected">Not Interested</option>
          <option value="interviewing">Interviewing</option>
          <option value="offered">Offered</option>
          <option value="hired">Hired</option>
        </select>
      </div>

      {/* ── Table ── */}
      <div className="table-card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                {exportMode && <th className="col-check"></th>}
                <th>Name</th>
                <th>Title</th>
                <th>Email</th>
                <th>Experience</th>
                <th>Skills</th>
                <th>Status</th>
                {!exportMode && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredCandidates.map((candidate) => {
                const isSelected  = selectedIds.has(candidate.id);
                const isMaxed     = selectedIds.size >= MAX_EXPORT && !isSelected;
                return (
                  <tr
                    key={candidate.id}
                    className={[
                      exportMode     ? 'row--export'    : '',
                      isSelected     ? 'row--selected'  : '',
                      isMaxed        ? 'row--dimmed'    : '',
                    ].filter(Boolean).join(' ')}
                    onClick={exportMode ? () => !isMaxed && toggleSelect(candidate.id) : undefined}
                    style={exportMode ? { cursor: isMaxed ? 'not-allowed' : 'pointer' } : {}}
                  >
                    {exportMode && (
                      <td className="col-check" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="export-checkbox"
                          checked={isSelected}
                          disabled={isMaxed}
                          onChange={() => !isMaxed && toggleSelect(candidate.id)}
                        />
                      </td>
                    )}
                    <td>
                      <div className="candidate-name">
                        <strong>{candidate.name}</strong>
                        {candidate.location && (
                          <div className="text-muted">
                            <i className="fas fa-map-marker-alt"></i> {candidate.location}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>{candidate.title}</td>
                    <td>
                      {candidate.email && (
                        <a href={`mailto:${candidate.email}`}
                          onClick={e => exportMode && e.preventDefault()}>
                          {candidate.email}
                        </a>
                      )}
                    </td>
                    <td>{candidate.experience} years</td>
                    <td>
                      <div className="skills-cell">
                        {(candidate.skills || []).slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="skill-tag">{skill}</span>
                        ))}
                        {(candidate.skills || []).length > 3 && (
                          <span className="skill-tag">+{candidate.skills.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <select
                        value={candidate.status || 'new'}
                        onChange={(e) => { e.stopPropagation(); updateCandidateStatus(candidate.id, e.target.value); }}
                        onClick={(e) => e.stopPropagation()}
                        className="status-select"
                        disabled={exportMode}
                      >
                        <option value="new">New</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="rejected">Not Interested</option>
                        <option value="interviewing">Interviewing</option>
                        <option value="offered">Offered</option>
                        <option value="hired">Hired</option>
                      </select>
                    </td>
                    {!exportMode && (
                      <td>
                        <div className="action-buttons">
                          <a href={`${API_URL}/api/candidate/${candidate.id}/download`}
                            download className="btn btn-sm btn-secondary" title="Download Resume">
                            <i className="fas fa-download"></i>
                          </a>
                          <ShareMenu candidate={candidate} size="card" />
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredCandidates.length === 0 && (
            <div className="empty-state">
              <i className="fas fa-users"></i>
              <p>No candidates found</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Floating export tray (when items selected) ── */}
      {exportMode && selectedIds.size > 0 && (
        <div className="export-tray">
          <span className="export-tray__count">
            <strong>{selectedIds.size}</strong> candidate{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <button className="export-action-btn export-action-btn--copy" onClick={handleExportCopy}>
            <i className={`fas fa-${copyDone ? 'check' : 'clipboard'}`}></i>
            {copyDone ? 'Copied!' : 'Copy Profiles'}
          </button>
          <button className="export-action-btn export-action-btn--email" onClick={handleExportEmail}>
            <i className="fas fa-envelope"></i> Email
          </button>
          <button className="export-action-btn export-action-btn--clear"
            onClick={() => setSelectedIds(new Set())}>
            Clear
          </button>
        </div>
      )}

    </div>
  );
}

export default Candidates;
