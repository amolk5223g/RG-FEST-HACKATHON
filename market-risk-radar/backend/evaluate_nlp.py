"""
Model Evaluation Script for MarketPulse Risk Radar FinBERT Pipeline
Evaluates accuracy, macro precision, recall, F1-score, and confusion matrix
against 30 curated financial headlines in sample_news.json.
Outputs evaluation metrics to eval_metrics.json.
"""

import json
import os
import sys
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    confusion_matrix,
    classification_report
)

# Ensure backend directory is in python path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from nlp_engine import analyze_headline


def run_evaluation():
    sample_news_path = os.path.join(CURRENT_DIR, "sample_news.json")
    output_metrics_path = os.path.join(CURRENT_DIR, "eval_metrics.json")

    with open(sample_news_path, "r", encoding="utf-8") as f:
        samples = json.load(f)

    classes = ["Positive", "Neutral", "Negative"]
    y_true = []
    y_pred = []
    detailed_results = []

    print(f"Evaluating {len(samples)} financial news samples with NLP pipeline...")

    for idx, sample in enumerate(samples, 1):
        headline = sample["headline"]
        true_sentiment = sample["true_sentiment"]

        analysis = analyze_headline(
            headline=headline,
            timestamp=sample.get("timestamp"),
            source=sample.get("source")
        )

        pred_sentiment = analysis["sentiment"]
        y_true.append(true_sentiment)
        y_pred.append(pred_sentiment)

        detailed_results.append({
            "id": sample.get("id", f"sample-{idx}"),
            "headline": headline,
            "true_sentiment": true_sentiment,
            "predicted_sentiment": pred_sentiment,
            "is_correct": bool(true_sentiment == pred_sentiment),
            "confidence": analysis["confidence"],
            "polarity_score": analysis["polarity_score"],
            "risk_score": analysis["risk_score"],
            "risk_category": analysis["risk_category"],
            "direct_tickers": analysis["direct_tickers"],
            "indirect_ripple_tickers": analysis["indirect_ripple_tickers"],
            "why_it_matters": analysis["why_it_matters"]
        })

    # Compute metrics using scikit-learn
    acc = float(accuracy_score(y_true, y_pred))
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, labels=classes, average="macro", zero_division=0
    )
    per_class_p, per_class_r, per_class_f1, per_class_support = precision_recall_fscore_support(
        y_true, y_pred, labels=classes, average=None, zero_division=0
    )

    cm = confusion_matrix(y_true, y_pred, labels=classes)

    class_breakdown = {}
    for i, cls_name in enumerate(classes):
        class_breakdown[cls_name] = {
            "precision": round(float(per_class_p[i]), 4),
            "recall": round(float(per_class_r[i]), 4),
            "f1_score": round(float(per_class_f1[i]), 4),
            "support": int(per_class_support[i])
        }

    confusion_matrix_dict = {
        "labels": classes,
        "matrix": cm.tolist()
    }

    metrics_payload = {
        "model_name": "ProsusAI/finbert (Financial Domain Sentiment Transformer)",
        "dataset_size": len(samples),
        "overall": {
            "accuracy": round(acc, 4),
            "macro_precision": round(float(precision), 4),
            "macro_recall": round(float(recall), 4),
            "macro_f1": round(float(f1), 4)
        },
        "per_class": class_breakdown,
        "confusion_matrix": confusion_matrix_dict,
        "sample_evaluations": detailed_results
    }

    with open(output_metrics_path, "w", encoding="utf-8") as out_f:
        json.dump(metrics_payload, out_f, indent=2)

    print("\n--- Model Evaluation Complete ---")
    print(f"Accuracy:         {acc * 100:.2f}%")
    print(f"Macro Precision:  {precision:.4f}")
    print(f"Macro Recall:     {recall:.4f}")
    print(f"Macro F1-Score:   {f1:.4f}")
    print("\nConfusion Matrix (Rows: True, Cols: Pred [Positive, Neutral, Negative]):")
    print(cm)
    print(f"\nSaved metrics to {output_metrics_path}")

    return metrics_payload


if __name__ == "__main__":
    run_evaluation()
