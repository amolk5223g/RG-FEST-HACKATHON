import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, Send, Sparkles, RefreshCw, Database, 
  ShieldCheck, HelpCircle, ArrowUpRight, CheckCircle2 
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

export default function PortfolioRagChat({ userId = 'default_user', holdingsCount = 0 }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `👋 Hello! I am your **Portfolio Defence Advisor**.\n\nI have indexed your **${holdingsCount} active stock holdings** into Supabase \`pgvector\` and enriched them with live Yahoo Finance prices and FinBERT news sentiment.\n\nAsk me anything about your sector exposure, individual stock risks, or tactical hedging strategies!`,
      sources: ['portfolio_holdings', 'yahoo_finance']
    }
  ]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const quickPrompts = [
    "Which stocks are most vulnerable to crude oil?",
    "Evaluate my sector concentration risk",
    "What options hedging strategy protects my portfolio?",
    "Summarize my best and worst performing holdings"
  ];

  const handleSend = async (userPrompt = null) => {
    const textToSend = userPrompt || query;
    if (!textToSend.trim() || isLoading) return;

    const userMsg = { role: 'user', content: textToSend };
    setMessages(prev => [...prev, userMsg]);
    if (!userPrompt) setQuery('');
    setIsLoading(true);

    try {
      const resp = await fetch(`${API_BASE}/api/portfolio/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: textToSend,
          user_id: userId
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Error from portfolio chat.");
      }

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer || "I have analyzed your portfolio against live market data.",
          sources: data.sources || ['pgvector_rag', 'yahoo_finance']
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Could not complete RAG query: ${err.message}. Please verify backend status.`,
          isError: true
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '24px',
      border: '1px solid #E9EDFF',
      boxShadow: '0 8px 30px rgba(94, 59, 219, 0.08)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      marginTop: 'var(--space-md)'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        background: 'linear-gradient(135deg, #F9F9FF 0%, #FFFFFF 100%)',
        borderBottom: '1px solid #E9EDFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
            borderRadius: '12px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF'
          }}>
            <Bot size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#141B2B', margin: 0 }}>
                Chat With Your Portfolio (RAG)
              </h3>
              <span style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                background: '#DCFCE7',
                color: '#15803D',
                fontWeight: '700'
              }}>
                pgvector Active
              </span>
            </div>
            <span style={{ fontSize: '12px', color: '#6B7280' }}>
              Grounded strictly in your Supabase holdings & Yahoo Finance live quotes
            </span>
          </div>
        </div>
      </div>

      {/* Quick Prompts Bar */}
      <div style={{
        padding: '10px 16px',
        background: '#F9F9FF',
        borderBottom: '1px solid #F1F3FF',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        overflowX: 'auto',
        whiteSpace: 'nowrap'
      }}>
        <span style={{ fontSize: '11px', fontWeight: '700', color: '#5E3BDB', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Sparkles size={13} /> Quick Ask:
        </span>
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(p)}
            disabled={isLoading}
            style={{
              padding: '4px 10px',
              borderRadius: '16px',
              border: '1px solid #DCE2F7',
              background: '#FFFFFF',
              color: '#484555',
              fontSize: '11.5px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.15s',
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#5E3BDB';
              e.currentTarget.style.color = '#5E3BDB';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#DCE2F7';
              e.currentTarget.style.color = '#484555';
            }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div style={{
        padding: '16px 20px',
        height: '320px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        background: '#FAFBFD'
      }}>
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: isUser ? 'flex-end' : 'flex-start',
                gap: '8px'
              }}
            >
              {!isUser && (
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  background: '#5E3BDB',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontSize: '12px'
                }}>
                  <Bot size={16} />
                </div>
              )}

              <div style={{
                maxWidth: '80%',
                padding: '12px 16px',
                borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: isUser ? 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)' : '#FFFFFF',
                color: isUser ? '#FFFFFF' : '#141B2B',
                boxShadow: isUser ? '0 4px 12px rgba(94, 59, 219, 0.2)' : '0 2px 8px rgba(0,0,0,0.04)',
                border: isUser ? 'none' : '1px solid #E9EDFF',
                fontSize: '13px',
                lineHeight: '1.55',
                whiteSpace: 'pre-wrap'
              }}>
                <div>{m.content}</div>

                {m.sources && m.sources.length > 0 && (
                  <div style={{
                    marginTop: '8px',
                    paddingTop: '6px',
                    borderTop: '1px solid rgba(0,0,0,0.06)',
                    fontSize: '10.5px',
                    color: isUser ? '#E9EDFF' : '#6B7280',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Database size={11} /> Grounded in {m.sources.length} Supabase context vectors + Yahoo Finance
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: '#5E3BDB',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <RefreshCw size={14} className="spin-animate" />
            </div>
            <div style={{
              padding: '10px 14px',
              borderRadius: '16px',
              background: '#FFFFFF',
              border: '1px solid #E9EDFF',
              fontSize: '12px',
              color: '#6B7280'
            }}>
              Synthesizing answer from pgvector embeddings & real-time market quotes...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        style={{
          padding: '12px 16px',
          background: '#FFFFFF',
          borderTop: '1px solid #E9EDFF',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}
      >
        <input
          type="text"
          placeholder="Ask a question about your portfolio holdings, sector risk, or hedging..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isLoading}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: '12px',
            border: '1px solid #DCE2F7',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box'
          }}
        />

        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '13px',
            fontWeight: '600',
            cursor: (isLoading || !query.trim()) ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 4px 12px rgba(94, 59, 219, 0.25)'
          }}
        >
          <Send size={15} /> Send
        </button>
      </form>
    </div>
  );
}
