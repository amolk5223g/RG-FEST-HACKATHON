import requests
import json

print("1. Testing GET /api/portfolio...")
res = requests.get('http://localhost:8000/api/portfolio').json()
print("GET /api/portfolio status:", res.get("status"))
data = res.get("data", {})
print("Total Invested: ₹", f"{data.get('total_invested', 0):,}")
print("Current Value: ₹", f"{data.get('total_current_value', 0):,}")
print(f"Portfolio P&L: ₹{data.get('portfolio_pnl', 0):,} ({data.get('portfolio_pnl_pct', 0)}%)")
print(f"Personal Risk Exposure Score: {data.get('risk_exposure_score')}% ({data.get('exposure_tier')})")
print("At Risk Capital: ₹", f"{data.get('at_risk_capital', 0):,}")
print("Safe Capital: ₹", f"{data.get('safe_capital', 0):,}")
print("Holdings Count:", len(data.get("holdings", [])))
for h in data.get("holdings", [])[:4]:
    print(f"  {h['ticker']}: {h['quantity']} @ ₹{h['buy_price']} | Status: {h['exposure_status']} (Risk: ₹{h['at_risk_capital']})")

print("\n2. Testing POST /api/portfolio/upload-text...")
test_csv = """ticker,quantity,buy_price
RELIANCE.NS,100,2900.00
INDIGO.NS,80,4300.00
TCS.NS,50,3800.00
"""
upload_res = requests.post(
    'http://localhost:8000/api/portfolio/upload-text',
    json={'csv_content': test_csv, 'user_id': 'default_user'}
).json()
print("Upload status:", upload_res.get("status"))
u_data = upload_res.get("data", {})
print("New Invested: ₹", f"{u_data.get('total_invested', 0):,}")
print(f"New Risk Score: {u_data.get('risk_exposure_score')}% ({u_data.get('exposure_tier')})")
print("Defense Advice:", u_data.get("executive_hedging_advice", "")[:120], "...")

print("\n3. Testing GET /api/portfolio/snapshots from Supabase...")
snap_res = requests.get('http://localhost:8000/api/portfolio/snapshots').json()
snapshots = snap_res.get("snapshots", [])
print(f"Snapshots saved in Supabase: {len(snapshots)}")
if snapshots:
    latest = snapshots[0]
    print(f"Latest Snapshot: Risk={latest.get('risk_exposure_score')}%, At Risk=₹{latest.get('at_risk_capital'):,}, Created={latest.get('created_at')}")

print("\n4. Testing POST /api/portfolio/load-sample...")
load_res = requests.post('http://localhost:8000/api/portfolio/load-sample').json()
print("Sample Load status:", load_res.get("status"))
print("Restored Holdings count:", len(load_res.get("data", {}).get("holdings", [])))
