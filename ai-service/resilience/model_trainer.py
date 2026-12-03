"""
Train the multi-task resilience LSTM on the ND-GAIN sequences produced by
build_sequences.py / build_dataset.py.

Shared trunk (LSTM -> LSTM -> Dense) feeding 7 independent output heads, one
per target (global gain score + 6 vulnerability sectors), each predicting
[t+1, t+2, t+3].

Run: python model_trainer.py  (from ai-service/resilience/, after
build_sequences.py has produced data/sequences.npz)
"""

import json
from pathlib import Path

import numpy as np
from tensorflow import keras
from tensorflow.keras import layers, regularizers

BASE_DIR = Path(__file__).resolve().parent
SEQUENCES_PATH = BASE_DIR / "data" / "sequences.npz"
MODELS_DIR = BASE_DIR / "models"

# v2: trained after fixing the gain_score 0-100 vs 0-1 scale mismatch in
# build_dataset.py. v1 files are kept on disk untouched for comparison.
MODEL_PATH = MODELS_DIR / "resilience_lstm_v2.keras"
HISTORY_PATH = MODELS_DIR / "training_history_v2.json"

TARGETS = ["global", "water", "food", "health", "ecosystems", "habitat", "infrastructure"]
HORIZON_LABELS = ["t+1", "t+2", "t+3"]

BATCH_SIZE = 32
MAX_EPOCHS = 200
EARLY_STOPPING_PATIENCE = 15
LEARNING_RATE = 0.001


def load_split(data: dict, split: str):
    X = data[f"X_{split}"]
    y = {target: data[f"y_{split}_{target}"] for target in TARGETS}
    iso3 = data[f"iso3_{split}"] if f"iso3_{split}" in data else None
    return X, y, iso3


def build_model(n_timesteps: int, n_features: int) -> keras.Model:
    inputs = keras.Input(shape=(n_timesteps, n_features), name="input_sequence")

    x = layers.LSTM(64, return_sequences=True)(inputs)
    x = layers.Dropout(0.2)(x)
    x = layers.LSTM(32)(x)
    x = layers.Dropout(0.2)(x)
    x = layers.Dense(32, activation="relu", kernel_regularizer=regularizers.l2(0.001))(x)

    outputs = {
        target: layers.Dense(3, activation="linear", name=f"{target}_output")(x)
        for target in TARGETS
    }

    model = keras.Model(inputs=inputs, outputs=outputs, name="resilience_lstm")

    # NB: for a dict-output functional model, loss/loss_weights/fit(y=...)/predict()
    # are keyed by the `outputs` dict keys (here: target names), while the
    # `metrics` dict must be keyed by the underlying layer names (here:
    # "<target>_output") - this is a quirk of Keras 3's compile_utils.
    loss = {target: "mse" for target in TARGETS}
    loss_weights = {target: 1.0 for target in TARGETS}

    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE),
        loss=loss,
        loss_weights=loss_weights,
        metrics={f"{target}_output": ["mae"] for target in TARGETS},
    )
    return model


def as_output_dict(y: dict) -> dict:
    return {target: y[target] for target in TARGETS}


def compute_metrics(y_true: dict, y_pred: dict) -> dict:
    """Returns {target: {horizon_label: {mae, rmse}}}"""
    results = {}
    for target in TARGETS:
        true_arr = y_true[target]
        pred_arr = y_pred[target]
        results[target] = {}
        for h_idx, h_label in enumerate(HORIZON_LABELS):
            diff = pred_arr[:, h_idx] - true_arr[:, h_idx]
            mae = float(np.mean(np.abs(diff)))
            rmse = float(np.sqrt(np.mean(diff ** 2)))
            results[target][h_label] = {"mae": mae, "rmse": rmse}
    return results


def persistence_baseline_predictions(X: np.ndarray) -> dict:
    """Naive 'no change' baseline: predict the last known value of each
    target's own feature column, repeated for all 3 horizons."""
    # feature order matches build_sequences.FEATURE_COLUMNS
    feature_index = {
        "global": 0,
        "vulnerability": 1,
        "readiness": 2,
        "water": 3,
        "food": 4,
        "health": 5,
        "ecosystems": 6,
        "habitat": 7,
        "infrastructure": 8,
        "economic": 9,
        "governance": 10,
        "social": 11,
    }
    last_step = X[:, -1, :]  # (n_samples, n_features)
    predictions = {}
    for target in TARGETS:
        last_value = last_step[:, feature_index[target]]
        predictions[target] = np.repeat(last_value[:, None], 3, axis=1)
    return predictions


def print_metrics_table(title: str, metrics: dict) -> None:
    print(f"\n{title}")
    header = f"{'target':<15}" + "".join(f"{h + ' MAE':>12}{h + ' RMSE':>12}" for h in HORIZON_LABELS)
    print(header)
    for target in TARGETS:
        row = f"{target:<15}"
        for h_label in HORIZON_LABELS:
            row += f"{metrics[target][h_label]['mae']:>12.4f}{metrics[target][h_label]['rmse']:>12.4f}"
        print(row)


def print_tunisia_focus(y_true: dict, y_pred: dict, iso3_test: np.ndarray) -> None:
    tun_indices = np.where(iso3_test == "TUN")[0]
    print(f"\nTunisia (TUN) test sequences: {len(tun_indices)}")
    for sample_num, idx in enumerate(tun_indices, start=1):
        print(f"\n--- TUN sample {sample_num} (test index {idx}) ---")
        for target in TARGETS:
            true_vals = y_true[target][idx]
            pred_vals = y_pred[target][idx]
            print(f"  {target:<15} true={np.round(true_vals, 4)}  pred={np.round(pred_vals, 4)}")


def main() -> None:
    data = np.load(SEQUENCES_PATH)

    X_train, y_train, _ = load_split(data, "train")
    X_val, y_val, _ = load_split(data, "val")
    X_test, y_test, iso3_test = load_split(data, "test")

    n_timesteps, n_features = X_train.shape[1], X_train.shape[2]
    model = build_model(n_timesteps, n_features)
    model.summary()

    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    callbacks = [
        keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=EARLY_STOPPING_PATIENCE,
            restore_best_weights=True,
        ),
        keras.callbacks.ModelCheckpoint(
            filepath=str(MODEL_PATH),
            monitor="val_loss",
            save_best_only=True,
        ),
    ]

    history = model.fit(
        X_train,
        as_output_dict(y_train),
        validation_data=(X_val, as_output_dict(y_val)),
        batch_size=BATCH_SIZE,
        epochs=MAX_EPOCHS,
        callbacks=callbacks,
        verbose=2,
    )

    # ModelCheckpoint already saved the best model, but save again explicitly
    # in case training finished without an improving epoch after restore.
    model.save(MODEL_PATH)

    history_dict = {k: [float(v) for v in vals] for k, vals in history.history.items()}
    with open(HISTORY_PATH, "w") as f:
        json.dump(history_dict, f, indent=2)

    n_epochs_run = len(history.history["loss"])

    # --- Evaluation on test set ---
    raw_predictions = model.predict(X_test, verbose=0)
    # predict() returns a dict keyed by the `outputs` dict keys (target names)
    if isinstance(raw_predictions, dict):
        y_pred = {target: raw_predictions[target] for target in TARGETS}
    else:
        # fallback: list ordered like model.output_names
        y_pred = {target: raw_predictions[i] for i, target in enumerate(TARGETS)}

    lstm_metrics = compute_metrics(y_test, y_pred)

    baseline_pred = persistence_baseline_predictions(X_test)
    baseline_metrics = compute_metrics(y_test, baseline_pred)

    print("\n" + "=" * 70)
    print("TRAINING SUMMARY")
    print("=" * 70)
    print(f"Epochs run: {n_epochs_run} / {MAX_EPOCHS} max")
    print(f"Final train loss: {history.history['loss'][-1]:.4f}")
    print(f"Final val loss: {history.history['val_loss'][-1]:.4f}")

    print_metrics_table("LSTM — MAE/RMSE by target x horizon (test set)", lstm_metrics)
    print_metrics_table("Persistence baseline — MAE/RMSE by target x horizon (test set)", baseline_metrics)

    if iso3_test is not None:
        print_tunisia_focus(y_test, y_pred, iso3_test)

    print(f"\nModel saved to: {MODEL_PATH}")
    print(f"Training history saved to: {HISTORY_PATH}")


if __name__ == "__main__":
    main()
