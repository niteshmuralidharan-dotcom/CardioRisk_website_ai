#!/usr/bin/env python3
"""Optional academic training example; NOT connected to the live illustrative demo API.
Use only an authorized, licensed Cleveland-schema CSV and review data provenance first.
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score,
                             precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC = ["age", "trestbps", "chol", "thalach", "oldpeak"]
CATEGORICAL = ["sex", "fbs", "cp", "restecg", "exang", "slope", "ca", "thal"]
FEATURES = NUMERIC + CATEGORICAL


def make_pipeline():
    # Every estimator is fit inside the sklearn Pipeline on the current training partition.
    numeric = Pipeline([("impute", SimpleImputer(strategy="median")),
                        ("scale", StandardScaler())])
    categorical = Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                            ("encode", OneHotEncoder(handle_unknown="ignore"))])
    prep = ColumnTransformer([("numeric", numeric, NUMERIC),
                              ("categorical", categorical, CATEGORICAL)])
    return Pipeline([("preprocess", prep),
                     ("classifier", LogisticRegression(penalty="l2", solver="liblinear",
                                                        max_iter=2000, class_weight=None,
                                                        random_state=42))])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", required=True, help="Authorized CSV with 13 features and binary target 0/1")
    parser.add_argument("--output", default="artifacts/cardiorisk_pipeline.joblib")
    args = parser.parse_args()
    data = pd.read_csv(args.data)
    missing = sorted(set(FEATURES + ["target"]) - set(data.columns))
    if missing:
        raise SystemExit("CSV is missing required columns: " + ", ".join(missing))
    data = data[FEATURES + ["target"]].copy()
    data["target"] = pd.to_numeric(data["target"], errors="coerce")
    if data["target"].isna().any() or not set(data["target"].unique()).issubset({0, 1}):
        raise SystemExit("target must contain only non-missing binary labels 0/1")
    X, y = data[FEATURES], data["target"].astype(int)
    if y.value_counts().min() < 3:
        raise SystemExit("Need at least 3 samples in each class for stratified 3-fold CV")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y)
    cv = StratifiedKFold(n_splits=5 if y_train.value_counts().min() >= 5 else 3,
                         shuffle=True, random_state=42)
    model = make_pipeline()
    scoring = {"accuracy": "accuracy", "precision": "precision", "recall": "recall",
               "f1": "f1", "roc_auc": "roc_auc"}
    cv_results = cross_validate(model, X_train, y_train, cv=cv, scoring=scoring,
                                return_train_score=False, error_score="raise")
    cv_summary = {name: {"mean": float(np.mean(cv_results[f"test_{name}"])),
                         "std": float(np.std(cv_results[f"test_{name}"]))}
                  for name in scoring}
    model.fit(X_train, y_train)
    prediction = model.predict(X_test)
    probability = model.predict_proba(X_test)[:, 1]
    tn, fp, fn, tp = confusion_matrix(y_test, prediction, labels=[0, 1]).ravel()
    test_metrics = {
        "accuracy": float(accuracy_score(y_test, prediction)),
        "precision": float(precision_score(y_test, prediction, zero_division=0)),
        "recall_sensitivity": float(recall_score(y_test, prediction, zero_division=0)),
        "specificity": float(tn / (tn + fp)) if (tn + fp) else None,
        "f1": float(f1_score(y_test, prediction, zero_division=0)),
        "roc_auc": float(roc_auc_score(y_test, probability)),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        "test_n": int(len(y_test)),
    }
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"pipeline": model, "features": FEATURES,
                 "metadata": {"training_rows": int(len(X_train)), "test_rows": int(len(X_test)),
                              "threshold": 0.5, "note": "Academic experiment; not clinical validation"}}, output)
    report_path = output.with_suffix(".metrics.json")
    report_path.write_text(json.dumps({"stratified_cv": cv_summary, "holdout": test_metrics,
                                       "warning": "Dataset-specific exploratory metrics only."}, indent=2))
    print(json.dumps({"artifact": str(output), "metrics": str(report_path),
                      "stratified_cv": cv_summary, "holdout": test_metrics}, indent=2))


if __name__ == "__main__":
    main()
