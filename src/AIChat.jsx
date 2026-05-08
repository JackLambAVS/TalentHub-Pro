import React, { useState, useEffect, useRef } from 'react';
import './AIChat.css';

const API_URL = 'https://9phvhe1kj3.execute-api.us-east-1.amazonaws.com/prod';

function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I'm your TalentHub recruiting assistant. Ask me to find candidates, check pipeline stats, or search by skills and experience."
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const sessionId = localStorage.getItem('auth_token');
      const response = await fetch(`${API_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Id': sessionId || ''
        },
        body: JSON.stringify({ message: text })
      });

      const data = await response.json();

      if (data.ok) {
        setMessages(prev => [...prev, { role: 'assistant', text: data.response }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: 'Sorry, I had trouble with that. Try asking something like "Find process engineers with 5 years experience".'
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: 'Connection error. Please try again.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Simple markdown-style bold rendering
  const renderText = (text) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const suggestions = [
    'Find process engineers with 5+ years',
    'Show pipeline stats',
    'Who has Six Sigma certification?',
    'Find candidates with Python skills',
  ];

  return (
    <div className="aichat-page">
      <div className="page-header">
        <div>
          <h1><i className="fas fa-robot"></i> AI Recruiting Assistant</h1>
          <p>Search your candidate database using natural language</p>
        </div>
      </div>

      <div className="aichat-container">
        <div className="aichat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`aichat-message ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="aichat-avatar">
                  <i className="fas fa-robot"></i>
                </div>
              )}
              <div className="aichat-bubble">
                {msg.text.split('\n').map((line, j) => (
                  <p key={j}>{renderText(line)}</p>
                ))}
              </div>
              {msg.role === 'user' && (
                <div className="aichat-avatar user">
                  <i className="fas fa-user"></i>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="aichat-message assistant">
              <div className="aichat-avatar">
                <i className="fas fa-robot"></i>
              </div>
              <div className="aichat-bubble typing">
                <span></span><span></span><span></span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length <= 1 && (
          <div className="aichat-suggestions">
            {suggestions.map((s, i) => (
              <button key={i} className="suggestion-chip" onClick={() => setInput(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="aichat-input-row">
          <textarea
            className="aichat-input"
            placeholder="Ask about candidates... (e.g. 'Find QA engineers in New Jersey')"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
          />
          <button
            className="aichat-send"
            onClick={sendMessage}
            disabled={!input.trim() || loading}
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

export default AIChat;
