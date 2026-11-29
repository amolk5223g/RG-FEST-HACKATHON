import requests
import json
import time

print("Checking backend health...")
for i in range(15):
    try:
        r = requests.get('http://localhost:8000/api/health', timeout=2)
        if r.status_code == 200:
            print("Backend online!")
            break
    except Exception:
        time.sleep(1)

# 1. Health check
health = requests.get('http://localhost:8000/api/health').json()
print('\n[1] HEALTH CHECK:\n', json.dumps(health, indent=2))

# 2. KPIs
kpis = requests.get('http://localhost:8000/api/kpis').json()
print('\n[2] KPIS:\n', json.dumps(kpis, indent=2))

# 3. News count
news = requests.get('http://localhost:8000/api/news').json()
print(f'\n[3] NEWS FEED COUNT: {len(news)}')

# 4. ML Info
ml_info = requests.get('http://localhost:8000/api/ml/info').json()
print(f'\n[4] ML INFO: Model={ml_info.get("model_name")}, Test R2={ml_info.get("metrics", {}).get("test_r2")}')

# 5. Full Quad-Engine Breaking News Analysis
headline = 'SEBI imposes Rs 25 Crore penalty on Reliance Industries for alleged regulatory violations in derivative trades'
print(f'\n[5] ANALYZING HEADLINE: "{headline}"')
analyze_res = requests.post('http://localhost:8000/api/analyze', json={'headline': headline}).json()
data = analyze_res.get('data', {})

print('=== QUAD-ENGINE INFERENCE RESULTS ===')
print(f'FinBERT Sentiment: {data.get("sentiment")} (Confidence: {data.get("confidence", 0):.2%}, Risk: {data.get("headline_risk_score")}/10)')
print(f'Risk Category: {data.get("risk_category")}')
print(f'Direct Companies: {[c["ticker"] for c in data.get("direct_companies", [])]}')
print(f'2nd-Order Ripples: {data.get("indirect_ripple_tickers")}')
print(f'Tavily Live Status: {data.get("tavily_market_intelligence", {}).get("status")}')
if data.get('tavily_market_intelligence', {}).get('status') == 'success':
    print(f'  Tavily Query: {data["tavily_market_intelligence"].get("query")}')
    print(f'  Tavily Market Sentiment: {data["tavily_market_intelligence"].get("market_sentiment")} ({data["tavily_market_intelligence"].get("market_risk_score")}/10)')
print(f'XGBoost Quant Status: {data.get("xgb_quant_forecast", {}).get("status")}')
if data.get('xgb_quant_forecast', {}).get('primary_forecast'):
    pf = data["xgb_quant_forecast"]["primary_forecast"]
    print(f'  XGBoost Asset: {pf.get("ticker")}, Current: ₹{pf.get("current_close")}, Target: ₹{pf.get("predicted_next_close")}, Direction: {pf.get("forecast_direction")}, ML Risk: {pf.get("ml_risk_score")}/10')
print(f'Fused Tri-Engine Severity Score: {data.get("risk_score")}/10')
print(f'Alerts Triggered: {analyze_res.get("alerts_triggered")} ({len(analyze_res.get("alerts", []))} alert(s))')

gemini = data.get('gemini_executive_brief', {})
print('\n=== GOOGLE GEMINI EXECUTIVE BRIEFING ===')
print(f'Status: {gemini.get("status")}')
print(f'Model Used: {gemini.get("model_used")}')
print(f'Institutional Risk Level: {gemini.get("institutional_risk_level")}')
print(f'Executive Summary: {gemini.get("executive_summary")}')
print(f'Ripple Transmission: {gemini.get("ripple_transmission")}')
print(f'Hedging Strategy: {gemini.get("hedging_strategy")}')
print(f'Key Drivers: {gemini.get("key_drivers")}')

# 6. Test on-demand Gemini brief endpoint
brief_res = requests.post('http://localhost:8000/api/gemini/brief', json={'headline': 'Crude oil prices surge 8% amid Middle East supply disruption concerns'}).json()
print('\n[6] ON-DEMAND GEMINI BRIEF TEST:')
print('Status:', brief_res.get('status'))
print('Model:', brief_res.get('gemini_brief', {}).get('model_used'))
print('Executive Brief:', brief_res.get('gemini_brief', {}).get('executive_summary'))
