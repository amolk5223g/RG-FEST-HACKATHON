"""
Trainer for User's Stock Price & Risk XGBoost Model
Sourced from user_repo/Stock_ML_Project/Stock_Price_XGBoost.ipynb
Trains XGBRegressor on historical daily Indian stock OHLCV data (2022-2024),
saves trained model weights and feature mappings to backend/xgb_stock_model.pkl.
"""

import os
import glob
import json
import time
import numpy as np
import pandas as pd
import joblib
from xgboost import XGBRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
# Check for data in user_repo or local
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(CURRENT_DIR)), "user_repo", "Stock_ML_Project", "stock_data")
if not os.path.exists(DATA_DIR):
    DATA_DIR = os.path.join(CURRENT_DIR, "stock_data")

MODEL_OUTPUT_PATH = os.path.join(CURRENT_DIR, "xgb_stock_model.pkl")
METADATA_OUTPUT_PATH = os.path.join(CURRENT_DIR, "xgb_metadata.json")
LATEST_FEATURES_PATH = os.path.join(CURRENT_DIR, "latest_stock_features.json")


def load_and_preprocess_data():
    print(f"Loading stock data from: {DATA_DIR}")
    frames = []
    for year in ["2022", "2023", "2024"]:
        year_path = os.path.join(DATA_DIR, year, "day", "*_day.csv")
        for f in glob.glob(year_path):
            d = pd.read_csv(f)
            d["ticker"] = os.path.basename(f).replace("_day.csv", "").upper()
            frames.append(d)

    paytm_path = os.path.join(DATA_DIR, "PAYTM", "PAYTM_day.csv")
    if os.path.exists(paytm_path):
        paytm = pd.read_csv(paytm_path)
        paytm["ticker"] = "PAYTM"
        frames.append(paytm)

    if not frames:
        raise FileNotFoundError(f"No stock data CSV files found in {DATA_DIR}")

    df = pd.concat(frames, ignore_index=True)
    df["date"] = pd.to_datetime(df["date"].str[:10])

    for col in ["yyyymmdd", "HHMM", "date_time"]:
        if col in df.columns:
            df = df.drop(columns=[col])

    df = df.drop_duplicates(subset=["ticker", "date"]).sort_values(["ticker", "date"]).reset_index(drop=True)

    # Feature Engineering (as defined in user's notebook)
    g = df.groupby("ticker")

    for l in [1, 2, 3, 5]:
        df[f"close_lag{l}"] = g["close"].shift(l)
    df["volume_lag1"] = g["volume"].shift(1)

    df["ret_1"] = g["close"].pct_change(1)
    df["ret_5"] = g["close"].pct_change(5)

    for w in [5, 10, 20]:
        df[f"sma_{w}"] = g["close"].transform(lambda s: s.rolling(w).mean())
        df[f"vol_{w}"] = g["close"].transform(lambda s: s.pct_change().rolling(w).std())

    df["hl_range"] = (df["high"] - df["low"]) / df["close"]
    df["oc_change"] = (df["close"] - df["open"]) / df["open"]
    df["dow"] = df["date"].dt.dayofweek

    # Categorical mapping
    ticker_categories = sorted(df["ticker"].unique().tolist())
    ticker_to_code = {t: idx for idx, t in enumerate(ticker_categories)}
    df["ticker_code"] = df["ticker"].map(ticker_to_code)

    # Target: next-day close
    df["target"] = g["close"].shift(-1)

    feature_cols = [
        "open", "high", "low", "close", "volume",
        "close_lag1", "close_lag2", "close_lag3", "close_lag5", "volume_lag1",
        "ret_1", "ret_5", "sma_5", "sma_10", "sma_20",
        "vol_5", "vol_10", "vol_20", "hl_range", "oc_change", "dow", "ticker_code"
    ]

    clean_df = df.dropna(subset=feature_cols + ["target"]).copy()

    # Save latest available feature rows per ticker for real-time inference
    latest_rows = {}
    for ticker, group in df.groupby("ticker"):
        valid_rows = group.dropna(subset=feature_cols)
        if not valid_rows.empty:
            last_row = valid_rows.iloc[-1]
            latest_rows[ticker] = {
                "date": last_row["date"].strftime("%Y-%m-%d"),
                "close": float(last_row["close"]),
                "open": float(last_row["open"]),
                "high": float(last_row["high"]),
                "low": float(last_row["low"]),
                "volume": float(last_row["volume"]),
                "features": {col: float(last_row[col]) for col in feature_cols}
            }

    with open(LATEST_FEATURES_PATH, "w", encoding="utf-8") as f:
        json.dump(latest_rows, f, indent=2)
    print(f"Saved latest feature profiles for {len(latest_rows)} stocks to {LATEST_FEATURES_PATH}")

    return clean_df, feature_cols, ticker_to_code


def train_model():
    start_time = time.time()
    df, feature_cols, ticker_to_code = load_and_preprocess_data()

    split_date = pd.Timestamp("2023-10-01")
    train = df[df["date"] < split_date]
    test = df[df["date"] >= split_date]

    X_train, y_train = train[feature_cols], train["target"]
    X_test, y_test = test[feature_cols], test["target"]

    print(f"Training XGBoost on {len(X_train)} samples across {len(ticker_to_code)} stocks...")

    model = XGBRegressor(
        n_estimators=300,
        learning_rate=0.05,
        max_depth=6,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    train_r2 = float(r2_score(y_train, train_pred))
    test_r2 = float(r2_score(y_test, test_pred))
    test_mae = float(mean_absolute_error(y_test, test_pred))
    test_rmse = float(np.sqrt(mean_squared_error(y_test, test_pred)))

    pred_up = test_pred > test["close"].values
    actual_up = y_test.values > test["close"].values
    direction_acc = float((pred_up == actual_up).mean() * 100)

    # Feature importance
    feat_importances = {
        col: float(imp) for col, imp in zip(feature_cols, model.feature_importances_)
    }
    sorted_importances = dict(sorted(feat_importances.items(), key=lambda x: x[1], reverse=True))

    metadata = {
        "model_name": "XGBoost Stock Price & Risk Forecaster",
        "trained_date": time.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "tickers_count": len(ticker_to_code),
        "tickers": list(ticker_to_code.keys()),
        "metrics": {
            "train_r2": round(train_r2, 4),
            "test_r2": round(test_r2, 4),
            "test_mae": round(test_mae, 2),
            "test_rmse": round(test_rmse, 2),
            "direction_accuracy_pct": round(direction_acc, 2)
        },
        "feature_cols": feature_cols,
        "feature_importances": sorted_importances,
        "ticker_to_code": ticker_to_code
    }

    joblib.dump(model, MODEL_OUTPUT_PATH)
    with open(METADATA_OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"\nModel saved successfully to {MODEL_OUTPUT_PATH}")
    print(f"Metadata saved to {METADATA_OUTPUT_PATH}")
    print(f"Elapsed time: {round(time.time() - start_time, 2)}s")
    print(f"Test R² Score: {test_r2:.4f} | Direction Accuracy: {direction_acc:.2f}% | MAE: ₹{test_mae:.2f}")


if __name__ == "__main__":
    train_model()
