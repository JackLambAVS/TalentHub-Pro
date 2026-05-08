import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import Search from './Search';
import AIChat from './AIChat';
import Candidates from './Candidates';
import CandidateDetail from './CandidateDetail';
import Positions from './Positions';
import Login from './Login';
import './App.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('auth_token'));
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!isLoggedIn) {
    return <Login onLogin={() => setIsLoggedIn(true)} />;
  }

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setIsLoggedIn(false);
  };

  const user = (() => {
    try { return JSON.parse(localStorage.getItem('auth_user') || '{}'); }
    catch { return {}; }
  })();

  return (
    <Router>
      <div className={`app ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>

        <aside className="sidebar">
          <div className="sidebar-top">
            <div className="sidebar-logo">
              <i className="fas fa-briefcase"></i>
              {sidebarOpen && <span>TalentHub Pro</span>}
            </div>
            <button className="sidebar-toggle" onClick={() => setSidebarOpen(o => !o)}>
              <i className={`fas fa-${sidebarOpen ? 'chevron-left' : 'chevron-right'}`}></i>
            </button>
          </div>

          <nav className="sidebar-nav">
            {sidebarOpen && <p className="sidebar-section-label">MAIN</p>}
            <NavLink to="/" end className="sidebar-link">
              <i className="fas fa-search"></i>
              {sidebarOpen && <span>Search</span>}
            </NavLink>
            <NavLink to="/chat" className="sidebar-link">
              <i className="fas fa-robot"></i>
              {sidebarOpen && <span>AI Chat</span>}
            </NavLink>

            {sidebarOpen && <p className="sidebar-section-label">MANAGE</p>}
            <NavLink to="/candidates" className="sidebar-link">
              <i className="fas fa-users"></i>
              {sidebarOpen && <span>Candidates</span>}
            </NavLink>
            <NavLink to="/positions" className="sidebar-link">
              <i className="fas fa-briefcase"></i>
              {sidebarOpen && <span>Positions</span>}
            </NavLink>
          </nav>

          <div className="sidebar-footer">
            {sidebarOpen && (
              <div className="sidebar-user">
                <div className="sidebar-avatar">
                  {(user.name || 'A')[0].toUpperCase()}
                </div>
                <div className="sidebar-user-info">
                  <p className="sidebar-user-name">{user.name || 'Admin'}</p>
                  <p className="sidebar-user-role">{user.role || 'admin'}</p>
                </div>
              </div>
            )}
            <button className="sidebar-link logout-link" onClick={handleLogout}>
              <i className="fas fa-sign-out-alt"></i>
              {sidebarOpen && <span>Logout</span>}
            </button>
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Search />} />
            <Route path="/chat" element={<AIChat />} />
            <Route path="/candidates" element={<Candidates />} />
            <Route path="/candidates/:id" element={<CandidateDetail />} />
            <Route path="/positions" element={<Positions />} />
          </Routes>
        </main>

      </div>
    </Router>
  );
}

export default App;
