import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ShareMenu from './ShareMenu';

const API_URL = 'https://9phvhe1kj3.execute-api.us-east-1.amazonaws.com/prod';

export default function CandidateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res  = await fetch(`${API_URL}/api/candidate/${id}/details`);
        const data = await res.json();
        if (data.ok) setCandidate(data.candidate);
        else setError('Candidate not found.');
      } catch {
        setError('Failed to load candidate.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return (
    <div className="loading"><div className="spinner"></div><p>Loading profile...</p></div>
  );
  if (error) return (
    <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
      <i className="fas fa-user-slash" style={{ fontSize: '3rem', marginBottom: '1rem', display: 'block', opacity: 0.3 }}></i>
      <p>{error}</p>
      <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => navigate('/candidates')}>
        Back to Candidates
      </button>
    </div>
  );

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <button className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }}
        onClick={() => navigate('/candidates')}>
        <i className="fas fa-arrow-left"></i> All Candidates
      </button>

      <div className="card">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', marginBottom: '0.25rem' }}>
              {candidate.name}
            </h1>
            <p style={{ color: '#6b7280', fontSize: '1rem' }}>{candidate.title}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <a href={`${API_URL}/api/candidate/${id}/download`} download
              className="btn btn-secondary btn-sm">
              <i className="fas fa-download"></i> Resume
            </a>
            <ShareMenu candidate={candidate} size="modal" />
          </div>
        </div>

        {/* Info grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px,1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {candidate.experience != null && (
            <div className="info-item"><i className="fas fa-briefcase"></i><span>{candidate.experience} years experience</span></div>
          )}
          {candidate.location && (
            <div className="info-item"><i className="fas fa-map-marker-alt"></i><span>{candidate.location}</span></div>
          )}
          {candidate.email && (
            <div className="info-item"><i className="fas fa-envelope"></i><a href={`mailto:${candidate.email}`}>{candidate.email}</a></div>
          )}
          {candidate.phone && (
            <div className="info-item"><i className="fas fa-phone"></i><span>{candidate.phone}</span></div>
          )}
        </div>

        {/* Summary */}
        {candidate.summary && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '0.5rem', fontSize: '0.95rem' }}>
              <i className="fas fa-file-alt" style={{ color: '#6366f1', marginRight: '0.4rem' }}></i>Summary
            </h3>
            <p style={{ color: '#374151', lineHeight: 1.65 }}>{candidate.summary}</p>
          </div>
        )}

        {/* Skills */}
        {candidate.skills?.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>
              <i className="fas fa-code" style={{ color: '#6366f1', marginRight: '0.4rem' }}></i>Skills
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {candidate.skills.map((s, i) => (
                <span key={i} className="skill-tag">{s}</span>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {candidate.education?.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>
              <i className="fas fa-graduation-cap" style={{ color: '#6366f1', marginRight: '0.4rem' }}></i>Education
            </h3>
            {candidate.education.map((edu, i) => (
              <div key={i} style={{ background: '#f9fafb', borderRadius: 7, padding: '0.75rem', marginBottom: '0.4rem' }}>
                <strong style={{ display: 'block', marginBottom: '0.2rem' }}>{edu.degree}</strong>
                {edu.institution && <p style={{ color: '#6b7280', fontSize: '0.85rem' }}>{edu.institution}</p>}
                {edu.year && <p style={{ color: '#6b7280', fontSize: '0.85rem' }}>{edu.year}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Companies */}
        {candidate.companies?.length > 0 && (
          <div>
            <h3 style={{ fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>
              <i className="fas fa-building" style={{ color: '#6366f1', marginRight: '0.4rem' }}></i>Experience
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {candidate.companies.map((co, i) => (
                <span key={i} style={{ background: '#f3f4f6', color: '#374151', padding: '0.35rem 0.75rem', borderRadius: 7, fontSize: '0.82rem' }}>{co}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
