import requests
import json

def test_pipeline():
    print("=== Testing End-to-End Analysis with Tavily (topic='finance') ===")
    url = "http://localhost:8000/api/analyze"
    payload = {
        "headline": "Brent crude surges 8% to $94 as Red Sea tanker attacks trigger fuel shock",
        "source": "Live Terminal Input"
    }
    r = requests.post(url, json=payload)
    assert r.status_code == 200, f"Expected 200, got {r.status_code}"
    res = r.json()
    data = res["data"]

    print("Headline:", data["headline"])
    print("FinBERT Sentiment:", data["sentiment"], "| Confidence:", data["confidence"])
    print("Direct Tickers:", data["direct_tickers"])
    print("2nd-Order Ripple Tickers:", data["indirect_ripple_tickers"])
    print("Headline Risk Score:", data.get("headline_risk_score"))
    print("Final Combined Risk Score:", data.get("risk_score"))

    tavily = data.get("tavily_market_intelligence", {})
    print("\nTavily Intelligence Status:", tavily.get("status"))
    print("Tavily Query (topic=finance):", tavily.get("query"))
    print("Tavily Live Market Sentiment:", tavily.get("market_sentiment"))
    print("Tavily Live Market Risk Score:", tavily.get("market_risk_score"))
    print("Live Results Count:", len(tavily.get("results", [])))

    for i, item in enumerate(tavily.get("results", []), 1):
        print(f"  [{i}] {item.get('title')}")
        print(f"      URL: {item.get('url')}")
        print(f"      Snippet: {item.get('content')[:120]}...")

    print("\nWhy It Matters Summary:")
    print(data.get("why_it_matters"))
    print("\nAlerts Triggered:", res.get("alerts_triggered"))
    print("=== All Validations Passed Successfully! ===")

if __name__ == "__main__":
    test_pipeline()
