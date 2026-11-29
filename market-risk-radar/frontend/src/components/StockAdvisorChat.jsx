import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  Trash2,
  TrendingUp,
  TrendingDown,
  Clock,
  Info,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  BarChart2
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

const SUGGESTED_QUESTIONS = [
  'Which Indian stocks look promising right now?',
  'Which stocks could benefit from recent FII investments?',
  'Should I consider investing in Reliance, TCS or Infosys?',
  'Which sectors currently have positive market sentiment?',
  'What are the key risks for INDIGO.NS given crude oil trends?',
  'Compare Reliance and Tata Motors performance and outlook'
];

export default function StockAdvisorChat() {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: `### Welcome to MarketPulse AI Stock Advisor!
I'm powered by **Groq Ultra-Fast LLM**, live **Yahoo Finance** Indian stock quotes, and **Tavily Financial Intelligence**.

Ask me any question about:
- Indian large-cap and mid-cap stocks (NSE/BSE)
- Stock comparisons (e.g. *Reliance vs TCS*, *HDFC Bank vs ICICI*)
- Recent FII inflows, crude oil shocks, or RBI policy impacts
- Sector tailwinds, margin risks, and valuation outlooks

*Click one of the suggested prompts below or type your question to get started.*`,
      referenced_quotes: [
        { ticker: '^NSEI', name: 'NIFTY 50', last_price: 25607.20, change: -277.30, percent_change: -1.07 },
        { ticker: 'RELIANCE.NS', name: 'Reliance Industries', last_price: 1382.60, change: -13.60, percent_change: -0.97 },
        { ticker: 'TCS.NS', name: 'Tata Consultancy', last_price: 2572.50, change: -67.80, percent_change: -2.57 }
      ]
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textToSend = null) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      // Build history excluding welcome prompt
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload
        })
      });

      const json = await res.json();
      if (json.status === 'success') {
        const botMsg = {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: json.answer,
          model_used: json.model_used,
          referenced_quotes: json.referenced_quotes || []
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        throw new Error(json.detail || 'Could not fetch advisor response');
      }
    } catch (err) {
      console.error('Advisor chat error:', err);
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `### ⚠️ Advisory Connection Error
Could not connect to Groq AI Advisor endpoint. Please ensure the backend is running and the GROQ_API_KEY is active.

*Detailed error:* ${err.message}`
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm('Clear current advisor conversation history?')) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `### Conversation Cleared
Ask any question about Indian stocks, sector trends, or portfolio risks.`,
          referenced_quotes: []
        }
      ]);
    }
  };

  return (
    <div className="advisor-chat-container" role="region" aria-label="AI Stock Advisor Chat">
      {/* Advisor Top Bar */}
      <div className="advisor-top-bar">
        <div className="advisor-title-group">
          <div className="advisor-bot-avatar">
            <Bot size={20} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 className="advisor-title">AI Stock Advisor</h2>
              <span className="groq-pill-badge">Powered by Groq API</span>
            </div>
            <p className="advisor-sub">Natural Language Indian Equities Research & Live Yahoo Finance Signals</p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          className="advisor-clear-btn"
          title="Clear Conversation"
          aria-label="Clear Chat History"
        >
          <Trash2 size={14} />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="advisor-messages-track">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`chat-bubble-row ${isUser ? 'user-bubble-row' : 'bot-bubble-row'}`}
            >
              <div className={`chat-avatar ${isUser ? 'user-avatar-icon' : 'bot-avatar-icon'}`}>
                {isUser ? <User size={16} /> : <Bot size={16} />}
              </div>

              <div className={`chat-bubble-content ${isUser ? 'user-bubble' : 'bot-bubble'}`}>
                {/* Message Body */}
                <div className="chat-markdown-body">
                  {msg.content.split('\n').map((line, idx) => {
                    if (line.startsWith('### ')) {
                      return <h4 key={idx} className="chat-heading">{line.replace('### ', '')}</h4>;
                    }
                    if (line.startsWith('**') && line.endsWith('**')) {
                      return <strong key={idx} className="chat-bold-line">{line.replace(/\*\*/g, '')}</strong>;
                    }
                    if (line.startsWith('- ')) {
                      return <li key={idx} className="chat-list-item">{line.replace('- ', '')}</li>;
                    }
                    if (!line.trim()) {
                      return <div key={idx} style={{ height: '6px' }} />;
                    }
                    return <p key={idx} className="chat-p">{line}</p>;
                  })}
                </div>

                {/* Referenced Live Yahoo Finance Quotes */}
                {msg.referenced_quotes && msg.referenced_quotes.length > 0 && (
                  <div className="chat-quotes-strip">
                    <span className="chat-quotes-label">
                      <BarChart2 size={12} color="#5E3BDB" /> Live Yahoo Finance Quotes:
                    </span>
                    <div className="chat-quotes-cards-row">
                      {msg.referenced_quotes.map((q, i) => {
                        const isPos = (q.change || 0) >= 0;
                        return (
                          <div key={i} className="quote-micro-card">
                            <div className="quote-micro-head">
                              <span className="quote-micro-ticker">{q.ticker}</span>
                              <span className={`quote-micro-pct ${isPos ? 'green' : 'red'}`}>
                                {isPos ? '+' : ''}{q.percent_change}%
                              </span>
                            </div>
                            <span className="quote-micro-price">
                              ₹{Number(q.last_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {msg.model_used && (
                  <div className="chat-meta-tag">
                    Engine: {msg.model_used}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="chat-bubble-row bot-bubble-row">
            <div className="chat-avatar bot-avatar-icon">
              <Bot size={16} />
            </div>
            <div className="chat-bubble-content bot-bubble loading-bubble">
              <RefreshCw size={14} className="animate-spin" color="#5E3BDB" />
              <span>Groq AI is analyzing market signals and retrieving live prices...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions (Chips) */}
      <div className="advisor-suggestions-wrapper">
        <span className="suggestions-label">
          <Sparkles size={12} color="#5E3BDB" /> Suggested:
        </span>
        <div className="suggestions-scroll">
          {SUGGESTED_QUESTIONS.map((q, i) => (
            <button
              key={i}
              className="suggestion-chip-btn"
              onClick={() => handleSend(q)}
              disabled={isLoading}
            >
              {q}
              <ArrowRight size={10} />
            </button>
          ))}
        </div>
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="advisor-input-bar"
      >
        <input
          type="text"
          className="advisor-text-input"
          placeholder="Ask AI Stock Advisor (e.g. Which stocks benefit from FII inflow? Compare TCS & Infosys)..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          disabled={isLoading}
          aria-label="Ask AI Stock Advisor"
        />
        <button
          type="submit"
          className="advisor-send-btn"
          disabled={!inputMessage.trim() || isLoading}
          aria-label="Send Message"
        >
          <Send size={15} />
        </button>
      </form>

      {/* Footer Disclaimer */}
      <div className="advisor-disclaimer">
        <Info size={12} style={{ flexShrink: 0 }} />
        <span>
          <strong>Disclaimer:</strong> AI Stock Advisor uses the Groq API and Yahoo Finance market data for research and education. It does not provide certified financial advice or guarantee returns. Verify with a SEBI-registered advisor before investing.
        </span>
      </div>
    </div>
  );
}
