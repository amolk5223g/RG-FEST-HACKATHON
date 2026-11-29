import React, { useState } from 'react';
import { 
  FileSpreadsheet, CheckCircle2, AlertTriangle, X, Plus, 
  Trash2, Save, RefreshCw, Edit3, ArrowRight 
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

export default function CsvPreviewEditorModal({ 
  isOpen, 
  onClose, 
  initialHoldings = [], 
  filename = 'portfolio.csv', 
  onSaveSuccess,
  userId = 'default_user' 
}) {
  const [holdings, setHoldings] = useState(initialHoldings);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sync initialHoldings whenever modal opens
  React.useEffect(() => {
    if (initialHoldings && initialHoldings.length > 0) {
      setHoldings(initialHoldings.map((h, idx) => ({
        id: idx + 1,
        ticker: (h.ticker || '').toUpperCase(),
        company_name: h.company_name || h.name || '',
        quantity: h.quantity || 1,
        buy_price: h.buy_price || h.price || 100,
        current_price: h.current_price || h.buy_price || 100
      })));
    }
  }, [initialHoldings, isOpen]);

  if (!isOpen) return null;

  const handleCellChange = (id, field, value) => {
    setHoldings(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleAddRow = () => {
    const newId = holdings.length > 0 ? Math.max(...holdings.map(h => h.id)) + 1 : 1;
    setHoldings([
      ...holdings,
      {
        id: newId,
        ticker: 'RELIANCE.NS',
        company_name: 'Reliance Industries Ltd',
        quantity: 10,
        buy_price: 2900.0,
        current_price: 2980.0
      }
    ]);
  };

  const handleDeleteRow = (id) => {
    if (holdings.length <= 1) {
      setErrorMsg("Portfolio must contain at least one stock holding.");
      return;
    }
    setHoldings(prev => prev.filter(h => h.id !== id));
  };

  const handleSaveToSupabase = async () => {
    setErrorMsg('');
    setIsSaving(true);

    // Validate holdings
    const validRows = [];
    for (let i = 0; i < holdings.length; i++) {
      const h = holdings[i];
      let t = (h.ticker || '').trim().toUpperCase();
      if (!t) {
        setErrorMsg(`Row ${i + 1}: Ticker symbol cannot be empty.`);
        setIsSaving(false);
        return;
      }
      if (!t.endsWith('.NS') && !t.endsWith('.BO') && !t.startsWith('^')) {
        t = `${t}.NS`;
      }
      const qty = parseFloat(h.quantity);
      const price = parseFloat(h.buy_price);
      if (isNaN(qty) || qty <= 0) {
        setErrorMsg(`Row ${i + 1} (${t}): Quantity must be a positive number.`);
        setIsSaving(false);
        return;
      }
      if (isNaN(price) || price <= 0) {
        setErrorMsg(`Row ${i + 1} (${t}): Buy price must be a positive number.`);
        setIsSaving(false);
        return;
      }

      validRows.append ? validRows.append({
        ticker: t,
        company_name: h.company_name || t,
        quantity: qty,
        buy_price: price,
        current_price: parseFloat(h.current_price || price)
      }) : validRows.push({
        ticker: t,
        company_name: h.company_name || t,
        quantity: qty,
        buy_price: price,
        current_price: parseFloat(h.current_price || price)
      });
    }

    try {
      const resp = await fetch(`${API_BASE}/api/portfolio/update-holdings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          filename: filename || 'portfolio.csv',
          holdings: validRows
        })
      });

      const json = await resp.json();
      if (!resp.ok || json.status !== 'success') {
        throw new Error(json.detail || "Failed to save holdings to Supabase.");
      }

      try {
        localStorage.setItem(`marketpulse_holdings_${userId}`, JSON.stringify(validRows));
      } catch (cacheErr) {
        // Non-critical local storage cache
      }

      if (onSaveSuccess) {
        onSaveSuccess(json.data);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Compute live preview totals
  const totalInvested = holdings.reduce((sum, h) => sum + (parseFloat(h.quantity || 0) * parseFloat(h.buy_price || 0)), 0);

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(20, 27, 43, 0.65)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px'
    }}>
      <div style={{
        background: '#FFFFFF',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '720px',
        boxShadow: '0 20px 50px rgba(94, 59, 219, 0.2)',
        overflow: 'hidden',
        border: '1px solid #E9EDFF',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '85vh'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '12px',
              padding: '8px'
            }}>
              <FileSpreadsheet size={22} color="#FFFFFF" />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>
                CSV Preview & Inline Editor
              </h2>
              <span style={{ fontSize: '12px', color: '#E9EDFF', opacity: 0.9 }}>
                File: {filename} • {holdings.length} Holdings • Total Cost: ₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              color: '#FFFFFF',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div style={{
            background: '#FEE2E2',
            color: '#B91C1C',
            padding: '12px 24px',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            borderBottom: '1px solid #FCA5A5'
          }}>
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Editable Table */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}>
            <span style={{ fontSize: '13px', color: '#6B7280' }}>
              Review or adjust holding quantities and buy prices before committing to Supabase:
            </span>
            <button
              onClick={handleAddRow}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: '#F1F3FF',
                color: '#5E3BDB',
                border: '1px solid rgba(94, 59, 219, 0.2)',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              <Plus size={14} /> Add Stock Row
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F9F9FF', borderBottom: '2px solid #E9EDFF', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px', color: '#484555', fontWeight: '600' }}>NSE Ticker</th>
                <th style={{ padding: '10px 12px', color: '#484555', fontWeight: '600' }}>Company Name</th>
                <th style={{ padding: '10px 12px', color: '#484555', fontWeight: '600' }}>Quantity</th>
                <th style={{ padding: '10px 12px', color: '#484555', fontWeight: '600' }}>Buy Price (₹)</th>
                <th style={{ padding: '10px 12px', color: '#484555', fontWeight: '600' }}>Total Cost (₹)</th>
                <th style={{ padding: '10px 8px', width: '40px' }}></th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => {
                const rowCost = (parseFloat(h.quantity) || 0) * (parseFloat(h.buy_price) || 0);
                return (
                  <tr key={h.id} style={{ borderBottom: '1px solid #F1F3FF' }}>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        type="text"
                        value={h.ticker}
                        onChange={(e) => handleCellChange(h.id, 'ticker', e.target.value.toUpperCase())}
                        style={{
                          width: '100px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #DCE2F7',
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#5E3BDB'
                        }}
                      />
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        type="text"
                        value={h.company_name}
                        onChange={(e) => handleCellChange(h.id, 'company_name', e.target.value)}
                        style={{
                          width: '180px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #DCE2F7',
                          fontSize: '13px'
                        }}
                      />
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        type="number"
                        min="1"
                        value={h.quantity}
                        onChange={(e) => handleCellChange(h.id, 'quantity', e.target.value)}
                        style={{
                          width: '70px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #DCE2F7',
                          fontSize: '13px',
                          textAlign: 'right'
                        }}
                      />
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        type="number"
                        step="0.05"
                        min="0.1"
                        value={h.buy_price}
                        onChange={(e) => handleCellChange(h.id, 'buy_price', e.target.value)}
                        style={{
                          width: '90px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #DCE2F7',
                          fontSize: '13px',
                          textAlign: 'right'
                        }}
                      />
                    </td>
                    <td style={{ padding: '8px 12px', fontWeight: '600', color: '#141B2B' }}>
                      ₹{rowCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleDeleteRow(h.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#DC2626',
                          cursor: 'pointer',
                          padding: '4px'
                        }}
                        title="Delete holding"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '16px 24px',
          background: '#F9F9FF',
          borderTop: '1px solid #E9EDFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 18px',
              borderRadius: '12px',
              border: '1px solid #DCE2F7',
              background: '#FFFFFF',
              color: '#484555',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleSaveToSupabase}
            disabled={isSaving}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #15803D 0%, #16A34A 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '14px',
              fontWeight: '600',
              cursor: isSaving ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
            }}
          >
            {isSaving ? <RefreshCw size={18} className="spin-animate" /> : <Save size={18} />}
            {isSaving ? 'Indexing & Persisting...' : 'Confirm & Save to Supabase'}
          </button>
        </div>
      </div>
    </div>
  );
}
