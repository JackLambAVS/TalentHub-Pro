import React, { useState, useEffect, useRef, useCallback } from 'react';
import './Search.css';
import ShareMenu from './ShareMenu';
import {
  MAX_EXPORT, fetchFullDetails, buildBulkText, buildBulkMailto
} from './exportUtils';

const API_URL = 'https://9phvhe1kj3.execute-api.us-east-1.amazonaws.com/prod';

function Search() {
  const [searchQuery, setSearchQuery] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Export mode
  const [exportMode, setExportMode]   = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [copyDone, setCopyDone]       = useState(false);
  const [exporting, setExporting]     = useState(false);

  // Autocomplete
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const searchRef = useRef(null);

  // Filters — experience [0,0] means no limit on max
  const [filters, setFilters] = useState({
    location: '',
    experience: [0, 0],
    skills: [],
    experienceLevel: [],
    education: [],
    workAuth: [],
    remote: []
  });

  const [skillInput, setSkillInput] = useState('');
  const [filterOptions, setFilterOptions] = useState({
    skills: [],
    locations: [],
    companies: []
  });

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchFilterOptions = async () => {
    try {
      const response = await fetch(`${API_URL}/api/filters/options`);
      const data = await response.json();
      if (data.ok) {
        setFilterOptions({
          skills: data.skills || [],
          locations: data.locations || [],
          companies: data.companies || []
        });
      }
    } catch (err) {
      console.error('Error fetching filter options:', err);
    }
  };

  const fetchAutocomplete = async (query) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/autocomplete?q=${encodeURIComponent(query)}&field=all`);
      const data = await response.json();
      setSuggestions(data);
      setShowSuggestions(true);
      setActiveSuggestion(-1);
    } catch (err) {
      console.error('Autocomplete error:', err);
      setSuggestions([]);
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    fetchAutocomplete(value);
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    handleSearch(suggestion);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestion(prev =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestion(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && suggestions[activeSuggestion]) {
        handleSuggestionClick(suggestions[activeSuggestion]);
      } else {
        handleSearch();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handleSearch = async (query = searchQuery) => {
    if (!query.trim() && filters.skills.length === 0 && !filters.location) {
      return;
    }

    setLoading(true);
    setSearched(true);

    // When max experience is 0 (blank / "any"), send 100 so Lambda doesn't filter
    const expMin = filters.experience[0] || 0;
    const expMax = filters.experience[1] === 0 ? 100 : filters.experience[1];

    try {
      const response = await fetch(`${API_URL}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query,
          location: filters.location,
          filters: {
            ...filters,
            experience: [expMin, expMax]
          }
        })
      });

      const data = await response.json();
      if (Array.isArray(data)) {
        setCandidates(data);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (skillInput.trim() && !filters.skills.includes(skillInput.trim())) {
      setFilters(prev => ({
        ...prev,
        skills: [...prev.skills, skillInput.trim()]
      }));
      setSkillInput('');
    }
  };

  const removeSkill = (skill) => {
    setFilters(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCandidates([]);
    setSearched(false);
    setFilters({
      location: '',
      experience: [0, 0],
      skills: [],
      experienceLevel: [],
      education: [],
      workAuth: [],
      remote: []
    });
  };

  const openCandidateModal = async (candidateId) => {
    try {
      const response = await fetch(`${API_URL}/api/candidate/${candidateId}/details`);
      const data = await response.json();
      if (data.ok) {
        setSelectedCandidate(data.candidate);
        setShowModal(true);
      }
    } catch (err) {
      console.error('Error fetching candidate details:', err);
    }
  };

  const updateCandidateStatus = async (candidateId, status) => {
    try {
      const response = await fetch(`${API_URL}/api/candidate/${candidateId}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        setCandidates(prev => prev.map(c =>
          c.id === candidateId ? { ...c, status } : c
        ));
        if (selectedCandidate && selectedCandidate.id === candidateId) {
          setSelectedCandidate(prev => ({ ...prev, status }));
        }
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  // Export helpers
  const toggleSelect = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < MAX_EXPORT) next.add(id);
      return next;
    });
  }, []);

  const selectedCandidates = candidates.filter(c => selectedIds.has(c.id));

  const enrichSelected = async () => {
    setExporting(true);
    const full = await Promise.all(selectedCandidates.map(fetchFullDetails));
    setExporting(false);
    return full;
  };

  const handleExportCopy = async () => {
    if (!selectedCandidates.length) return;
    const full = await enrichSelected();
    const text = buildBulkText(full);
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    }
    setCopyDone(true);
    setTimeout(() => setCopyDone(false), 2500);
  };

  const handleExportEmail = async () => {
    if (!selectedCandidates.length) return;
    const full = await enrichSelected();
    window.location.href = buildBulkMailto(full);
  };

  const exitExport = () => { setExportMode(false); setSelectedIds(new Set()); setCopyDone(false); };

  const activeFilterCount = filters.skills.length +
    (filters.experience[0] > 0 || filters.experience[1] > 0 ? 1 : 0);

  const AVATAR_COLORS = [
    '#2563eb','#059669','#ea580c','#dc2626',
    '#0891b2','#db2777','#d97706','#0d9488','#65a30d','#1d4ed8'
  ];
  const getAvatarColor = (name) => {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = ((name.charCodeAt(i) + ((hash << 5) - hash)) | 0);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  };
  const getMatchColor = (score) => {
    if (score >= 90) return '#10b981';
    if (score >= 70) return '#3b82f6';
    return '#f59e0b';
  };

  return (
    <div className="search-page">

      {/* Dark hero section */}
      <div className="search-hero">
        <div className="search-hero-inner">
          <h1>Find Perfect Candidates</h1>
          <p>Search through resumes with advanced AI-powered matching</p>

          <div className="search-input-group" ref={searchRef}>
            <input
              type="text"
              placeholder="Search for candidates... (e.g., 'Python developer with 5 years experience')"
              value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={handleKeyDown}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              className="search-input"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="autocomplete-dropdown">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className={`autocomplete-item ${index === activeSuggestion ? 'active' : ''}`}
                    onClick={() => handleSuggestionClick(suggestion)}
                    onMouseEnter={() => setActiveSuggestion(index)}
                  >
                    <i className="fas fa-search"></i>
                    {suggestion}
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => handleSearch()}
              disabled={loading || (!searchQuery.trim() && filters.skills.length === 0)}
              className="search-btn"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
            {searched && (
              <button onClick={clearSearch} className="clear-btn">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="search-container">

        {/* Filters toggle bar */}
        <div className="filters-bar">
          <button
            className={`filters-toggle ${showFilters ? 'open' : ''}`}
            onClick={() => setShowFilters(f => !f)}
          >
            <i className="fas fa-sliders-h"></i>
            Filters
            {activeFilterCount > 0 && (
              <span className="filter-badge">{activeFilterCount}</span>
            )}
            <i className={`fas fa-chevron-${showFilters ? 'up' : 'down'} toggle-chevron`}></i>
          </button>
          {filters.skills.length > 0 && (
            <div className="active-filter-chips">
              {filters.skills.map(skill => (
                <span key={skill} className="active-chip">
                  {skill}
                  <button onClick={() => removeSkill(skill)} className="remove-skill">×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Collapsible filters panel */}
        {showFilters && (
          <div className="filters-section">
            <div className="filter-grid">
              <div className="filter-group">
                <label>Required Skills</label>
                <div className="skills-input">
                  <input
                    type="text"
                    placeholder="Type a skill and press Add"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                    className="filter-input"
                  />
                  <button onClick={addSkill} className="add-skill-btn">Add</button>
                </div>
                <div className="skills-tags">
                  {filters.skills.map(skill => (
                    <span key={skill} className="skill-tag">
                      {skill}
                      <button onClick={() => removeSkill(skill)} className="remove-skill">×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label>Years of Experience</label>
                <select
                  value={`${filters.experience[0]}-${filters.experience[1]}`}
                  onChange={(e) => {
                    const [min, max] = e.target.value.split('-').map(Number);
                    setFilters(prev => ({ ...prev, experience: [min, max] }));
                  }}
                  className="filter-input"
                >
                  <option value="0-0">Any experience</option>
                  <option value="0-2">0 – 2 years</option>
                  <option value="2-5">2 – 5 years</option>
                  <option value="5-10">5 – 10 years</option>
                  <option value="10-15">10 – 15 years</option>
                  <option value="15-0">15+ years</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {searched && (
          <div className="search-results">
            <div className="results-header">
              <h3>Search Results ({candidates.length} candidates found)</h3>
              {candidates.length > 0 && !loading && (
                exportMode ? (
                  <div className="results-export-bar">
                    <span className="export-banner__count">{selectedIds.size} / {MAX_EXPORT} selected</span>
                    <button className="export-action-btn export-action-btn--copy"
                      onClick={handleExportCopy} disabled={!selectedIds.size || exporting}>
                      <i className={`fas fa-${exporting ? 'spinner fa-spin' : copyDone ? 'check' : 'clipboard'}`}></i>
                      {exporting ? 'Fetching...' : copyDone ? 'Copied!' : 'Copy'}
                    </button>
                    <button className="export-action-btn export-action-btn--email"
                      onClick={handleExportEmail} disabled={!selectedIds.size || exporting}>
                      <i className="fas fa-envelope"></i> Email
                    </button>
                    <button className="export-action-btn export-action-btn--clear" onClick={exitExport}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-secondary btn-sm" onClick={() => setExportMode(true)}>
                    <i className="fas fa-file-export"></i> Export
                  </button>
                )
              )}
            </div>

            {loading && (
              <div className="loading">
                <i className="fas fa-spinner fa-spin"></i>
                Searching candidates...
              </div>
            )}

            {!loading && candidates.length === 0 && (
              <div className="no-results">
                <i className="fas fa-search"></i>
                <p>No candidates found matching your criteria</p>
                <p>Try adjusting your search terms or filters</p>
              </div>
            )}

            {!loading && candidates.length > 0 && (
              <div className="candidates-grid">
                {candidates.map((candidate, index) => {
                  const initials = candidate.name
                    ? candidate.name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase()
                    : '?';
                  const visibleSkills = (candidate.skills || []).slice(0, 5);
                  const extraSkills = (candidate.skills || []).length - visibleSkills.length;
                  const avatarColor = getAvatarColor(candidate.name);
                  const isSelected  = selectedIds.has(candidate.id);
                  const isMaxed     = selectedIds.size >= MAX_EXPORT && !isSelected;
                  return (
                  <div
                    key={candidate.id || index}
                    className={`candidate-card${exportMode ? ' card--export' : ''}${isSelected ? ' card--selected' : ''}${isMaxed ? ' card--dimmed' : ''}`}
                    onClick={exportMode ? () => !isMaxed && toggleSelect(candidate.id) : undefined}
                    style={exportMode ? { cursor: isMaxed ? 'not-allowed' : 'pointer' } : {}}
                  >
                    {exportMode && (
                      <div className="card-select-indicator">
                        <input type="checkbox" className="export-checkbox"
                          checked={isSelected} readOnly disabled={isMaxed} />
                      </div>
                    )}
                    <div className="card-top">
                      <div className="card-avatar" style={{ background: avatarColor }}>{initials}</div>
                      <div className="card-meta">
                        <div className="card-name-row">
                          <h4>{candidate.name}</h4>
                          {candidate.matchScore > 0 && (
                            <span className="match-score" style={{ background: getMatchColor(candidate.matchScore) }}>
                              {candidate.matchScore}% match
                            </span>
                          )}
                        </div>
                        <p className="card-title">{candidate.title}</p>
                        {candidate.experience != null && (
                          <p className="card-exp">
                            <i className="fas fa-briefcase"></i>
                            {candidate.experience} {candidate.experience === 1 ? 'year' : 'years'}
                          </p>
                        )}
                      </div>
                    </div>

                    {visibleSkills.length > 0 && (
                      <div className="candidate-skills">
                        {visibleSkills.map((skill, idx) => (
                          <span key={idx} className="skill-badge">{skill}</span>
                        ))}
                        {extraSkills > 0 && (
                          <span className="skill-badge overflow">+{extraSkills}</span>
                        )}
                      </div>
                    )}

                    {candidate.summary && (
                      <div className="candidate-summary">
                        <p>{candidate.summary.substring(0, 150)}...</p>
                      </div>
                    )}

                    <div className="candidate-actions">
                      <button
                        className="action-btn primary"
                        onClick={() => openCandidateModal(candidate.id)}
                      >
                        <i className="fas fa-eye"></i>
                        View Profile
                      </button>
                      <select
                        className="action-btn secondary"
                        value={candidate.status || 'new'}
                        onChange={(e) => {
                          e.stopPropagation();
                          updateCandidateStatus(candidate.id, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="new">New</option>
                        <option value="shortlisted">Shortlist</option>
                        <option value="interviewing">Interviewing</option>
                        <option value="offered">Offered</option>
                        <option value="hired">Hired</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <a
                        href={`${API_URL}/api/candidate/${candidate.id}/download`}
                        download
                        className="action-btn secondary"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <i className="fas fa-download"></i>
                      </a>
                      <ShareMenu candidate={candidate} size="card" />
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!searched && (
          <div className="search-tips">
            <h3>Search Tips</h3>
            <div className="tips-grid">
              <div className="tip">
                <i className="fas fa-lightbulb"></i>
                <h4>Be Specific</h4>
                <p>Try "Senior React developer with Node.js experience" instead of just "developer"</p>
              </div>
              <div className="tip">
                <i className="fas fa-filter"></i>
                <h4>Use Filters</h4>
                <p>Combine search terms with skill filters and experience range</p>
              </div>
              <div className="tip">
                <i className="fas fa-search-plus"></i>
                <h4>Try Different Terms</h4>
                <p>Search for both "JavaScript" and "JS", "Machine Learning" and "ML"</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating export tray */}
      {exportMode && selectedIds.size > 0 && (
        <div className="export-tray">
          <span className="export-tray__count">
            <strong>{selectedIds.size}</strong> selected
          </span>
          <button className="export-action-btn export-action-btn--copy"
            onClick={handleExportCopy} disabled={exporting}>
            <i className={`fas fa-${exporting ? 'spinner fa-spin' : copyDone ? 'check' : 'clipboard'}`}></i>
            {exporting ? 'Fetching...' : copyDone ? 'Copied!' : 'Copy Profiles'}
          </button>
          <button className="export-action-btn export-action-btn--email"
            onClick={handleExportEmail} disabled={exporting}>
            <i className="fas fa-envelope"></i> Email
          </button>
          <button className="export-action-btn export-action-btn--clear"
            onClick={() => setSelectedIds(new Set())}>Clear</button>
        </div>
      )}

      {showModal && selectedCandidate && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{selectedCandidate.name}</h2>
                <p className="modal-subtitle">{selectedCandidate.title}</p>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-section">
                <h3><i className="fas fa-user"></i> Contact Information</h3>
                <div className="info-grid">
                  {selectedCandidate.email && (
                    <div className="info-item">
                      <i className="fas fa-envelope"></i>
                      <span>{selectedCandidate.email}</span>
                    </div>
                  )}
                  {selectedCandidate.phone && (
                    <div className="info-item">
                      <i className="fas fa-phone"></i>
                      <span>{selectedCandidate.phone}</span>
                    </div>
                  )}
                  {selectedCandidate.location && (
                    <div className="info-item">
                      <i className="fas fa-map-marker-alt"></i>
                      <span>{selectedCandidate.location}</span>
                    </div>
                  )}
                  <div className="info-item">
                    <i className="fas fa-briefcase"></i>
                    <span>{selectedCandidate.experience} years experience</span>
                  </div>
                </div>
              </div>

              {selectedCandidate.summary && (
                <div className="modal-section">
                  <h3><i className="fas fa-file-alt"></i> Summary</h3>
                  <p>{selectedCandidate.summary}</p>
                </div>
              )}

              {selectedCandidate.skills && selectedCandidate.skills.length > 0 && (
                <div className="modal-section">
                  <h3><i className="fas fa-code"></i> Skills</h3>
                  <div className="skills-list">
                    {selectedCandidate.skills.map((skill, idx) => (
                      <span key={idx} className="skill-badge">{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidate.education && selectedCandidate.education.length > 0 && (
                <div className="modal-section">
                  <h3><i className="fas fa-graduation-cap"></i> Education</h3>
                  {selectedCandidate.education.map((edu, idx) => (
                    <div key={idx} className="education-item">
                      <strong>{edu.degree}</strong>
                      {edu.institution && <p>{edu.institution}</p>}
                      {edu.year && <p>{edu.year}</p>}
                    </div>
                  ))}
                </div>
              )}

              {selectedCandidate.companies && selectedCandidate.companies.length > 0 && (
                <div className="modal-section">
                  <h3><i className="fas fa-building"></i> Experience</h3>
                  <div className="companies-list">
                    {selectedCandidate.companies.map((company, idx) => (
                      <span key={idx} className="company-badge">{company}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <select
                  value={selectedCandidate.status || 'new'}
                  onChange={(e) => updateCandidateStatus(selectedCandidate.id, e.target.value)}
                  className="status-select"
                >
                  <option value="new">New</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="offered">Offered</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                </select>
                <ShareMenu candidate={selectedCandidate} size="modal" />
                <a
                  href={`${API_URL}/api/candidate/${selectedCandidate.id}/download`}
                  download
                  className="btn btn-primary"
                >
                  <i className="fas fa-download"></i>
                  Download Resume
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Search;
