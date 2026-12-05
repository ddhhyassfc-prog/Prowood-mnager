#!/usr/bin/env python3
"""Train and evaluate a 10-class UHaT handwritten Urdu digit classifier."""
from __future__ import annotations

from collections import Counter
from pathlib import Path
import json
import urllib.request
import zipfile

import numpy as np
from PIL import Image
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix, classification_report
import tensorflow as tf

SEED = 42
URL = "https://zenodo.org/records/3670611/files/data.zip?download=1"
ROOT = Path("urdu-digit-training")
ARCHIVE = ROOT / "data.zip"
DATA = ROOT / "data"
OUT = Path("urdu-digit-model")
IMAGE_SIZE = 28
BATCH_SIZE = 64
EPOCHS = 20

np.random.seed(SEED)
tf.random.set_seed(SEED)
ROOT.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)

if not ARCHIVE.exists():
    request = urllib.request.Request(URL, headers={"User-Agent": "WoodWorkPro-UrduDigitResearch/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response, ARCHIVE.open("wb") as target:
        while chunk := response.read(1024 * 1024):
            target.write(chunk)
with zipfile.ZipFile(ARCHIVE) as archive:
    archive.extractall(ROOT)

train_root = DATA / "digits_train_set"
test_root = DATA / "digits_test_set"
if not train_root.is_dir() or not test_root.is_dir():
    raise SystemExit(f"Unexpected UHaT archive layout. Expected {train_root} and {test_root}")

def load_images(folder: Path):
    images, labels = [], []
    for label in range(10):
        class_dir = folder / str(label)
        files = sorted(p for p in class_dir.rglob("*") if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff"})
        if not files:
            raise SystemExit(f"Missing images for digit class {label}: {class_dir}")
        for path in files:
            with Image.open(path) as image:
                image = image.convert("L").resize((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.LANCZOS)
                images.append(np.asarray(image, dtype=np.uint8))
                labels.append(label)
    return np.stack(images), np.asarray(labels, dtype=np.int64)

x_train_all, y_train_all = load_images(train_root)
x_test, y_test = load_images(test_root)
# Normalize polarity once for the whole corpus: dark handwriting on a light page
# becomes bright strokes on a dark background.
invert = float(x_train_all.mean()) > 127.0
if invert:
    x_train_all = 255 - x_train_all
    x_test = 255 - x_test
x_train_all = x_train_all.astype("float32") / 255.0
x_test = x_test.astype("float32") / 255.0
x_train_all = x_train_all[..., None]
x_test = x_test[..., None]

x_train, x_val, y_train, y_val = train_test_split(
    x_train_all, y_train_all, test_size=0.15, random_state=SEED, stratify=y_train_all
)

# Keep augmentation in the training input pipeline, not in the exported
# inference graph. This avoids TFLite resource-variable ops for Keras random
# augmentation layers and makes the Android model deterministic.
augment = tf.keras.Sequential([
    tf.keras.layers.RandomRotation(0.035, fill_mode="constant"),
    tf.keras.layers.RandomTranslation(0.06, 0.06, fill_mode="constant"),
    tf.keras.layers.RandomZoom(0.06, fill_mode="constant"),
], name="light_digit_augmentation")

train_ds = tf.data.Dataset.from_tensor_slices((x_train, y_train))
train_ds = train_ds.shuffle(len(y_train), seed=SEED, reshuffle_each_iteration=True)
train_ds = train_ds.batch(BATCH_SIZE)
train_ds = train_ds.map(
    lambda images, labels: (augment(images, training=True), labels),
    num_parallel_calls=tf.data.AUTOTUNE,
).prefetch(tf.data.AUTOTUNE)

inputs = tf.keras.Input(shape=(IMAGE_SIZE, IMAGE_SIZE, 1), name="digit_image")
x = inputs
x = tf.keras.layers.Conv2D(32, 3, padding="same", activation="relu")(x)
x = tf.keras.layers.BatchNormalization()(x)
x = tf.keras.layers.Conv2D(32, 3, padding="same", activation="relu")(x)
x = tf.keras.layers.MaxPooling2D()(x)
x = tf.keras.layers.Dropout(0.15)(x)
x = tf.keras.layers.Conv2D(64, 3, padding="same", activation="relu")(x)
x = tf.keras.layers.BatchNormalization()(x)
x = tf.keras.layers.Conv2D(64, 3, padding="same", activation="relu")(x)
x = tf.keras.layers.MaxPooling2D()(x)
x = tf.keras.layers.Dropout(0.20)(x)
x = tf.keras.layers.Flatten()(x)
x = tf.keras.layers.Dense(128, activation="relu")(x)
x = tf.keras.layers.Dropout(0.25)(x)
outputs = tf.keras.layers.Dense(10, activation="softmax", name="digit_probabilities")(x)
model = tf.keras.Model(inputs, outputs, name="uhat_urdu_digit_cnn")
model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
              loss="sparse_categorical_crossentropy", metrics=["accuracy"])
callbacks = [
    tf.keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=4, restore_best_weights=True),
    tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-5),
]
history = model.fit(train_ds, validation_data=(x_val, y_val),
                    epochs=EPOCHS, callbacks=callbacks, verbose=2)
test_loss, test_accuracy = model.evaluate(x_test, y_test, verbose=0)
probabilities = model.predict(x_test, batch_size=BATCH_SIZE, verbose=0)
predictions = probabilities.argmax(axis=1)
report = classification_report(y_test, predictions, labels=list(range(10)), output_dict=True, zero_division=0)
confusion = confusion_matrix(y_test, predictions, labels=list(range(10)))

model_path = OUT / "urdu_digit_cnn.keras"
model.save(model_path)
# Export through the SavedModel interface: TF 2.16 + Keras 3 does not
# reliably support TFLiteConverter.from_keras_model for all Keras builds.
saved_model_path = OUT / "saved_model"
model.export(saved_model_path)
converter = tf.lite.TFLiteConverter.from_saved_model(str(saved_model_path))
converter.optimizations = [tf.lite.Optimize.DEFAULT]
tflite_model = converter.convert()
(OUT / "urdu_digit_cnn.tflite").write_bytes(tflite_model)

# Validate the exported model on the same held-out samples before publishing it.
interpreter = tf.lite.Interpreter(model_path=str(OUT / "urdu_digit_cnn.tflite"))
interpreter.allocate_tensors()
input_detail = interpreter.get_input_details()[0]
output_detail = interpreter.get_output_details()[0]
# Compare a spread of held-out samples, not just the first image.
parity_indices = np.unique(np.linspace(0, len(x_test) - 1, min(64, len(x_test)), dtype=int))
parity_mismatches = []
for sample_index in parity_indices:
    sample = x_test[sample_index:sample_index + 1].astype(input_detail["dtype"])
    interpreter.set_tensor(input_detail["index"], sample)
    interpreter.invoke()
    tflite_prediction = int(interpreter.get_tensor(output_detail["index"]).argmax(axis=1)[0])
    keras_prediction = int(predictions[sample_index])
    if tflite_prediction != keras_prediction:
        parity_mismatches.append({"index": int(sample_index), "keras": keras_prediction, "tflite": tflite_prediction})
if parity_mismatches:
    raise SystemExit(f"TFLite parity check failed on {len(parity_mismatches)}/{len(parity_indices)} samples: {parity_mismatches[:8]}")
tflite_prediction = int(interpreter.get_tensor(output_detail["index"]).argmax(axis=1)[0])
keras_prediction = int(predictions[parity_indices[-1]])

metrics = {
    "dataset": "UHaT Urdu Handwritten Text Dataset, digit subsets only",
    "dataset_doi": "10.5281/zenodo.3670611",
    "license": "CC BY 4.0; cite Hazrat Ali et al., SN Applied Sciences (2020), DOI 10.1007/s42452-019-1914-1",
    "input": {"shape": [1, 28, 28, 1], "dtype": "float32", "range": [0.0, 1.0],
              "ink": "bright on dark" if invert else "dark on bright"},
    "output": {"shape": [1, 10], "meaning": "softmax probabilities for Western digit classes 0 through 9"},
    "counts": {"train_all": int(len(y_train_all)), "train": int(len(y_train)),
               "validation": int(len(y_val)), "test": int(len(y_test)),
               "train_by_digit": {str(k): int(v) for k, v in sorted(Counter(y_train_all).items())},
               "test_by_digit": {str(k): int(v) for k, v in sorted(Counter(y_test).items())}},
    "test_loss": float(test_loss),
    "test_accuracy": float(test_accuracy),
    "per_digit": {str(k): {"precision": report[str(k)]["precision"],
                           "recall": report[str(k)]["recall"],
                           "f1": report[str(k)]["f1-score"],
                           "support": report[str(k)]["support"]} for k in range(10)},
    "confusion_matrix": confusion.tolist(),
    "epochs_run": len(history.history["loss"]),
    "keras_prediction_first_test_sample": keras_prediction,
    "tflite_prediction_last_parity_sample": tflite_prediction,
    "tflite_parity_samples": int(len(parity_indices)),
    "tflite_parity_mismatches": int(len(parity_mismatches)),
    "tflite_bytes": len(tflite_model),
    "model_note": "Single cropped numeral classifier only; not a full-page OCR or dimension detector."
}
(OUT / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(metrics, ensure_ascii=False, indent=2))
