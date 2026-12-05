import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const native = readFileSync(new URL('../native/android/UrduDigitClassifierPlugin.java', import.meta.url), 'utf8');
const entry = readFileSync(new URL('../native-printer-entry.js', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/android-apk.yml', import.meta.url), 'utf8');

test('native Urdu digit bridge loads the bundled TFLite model asset', () => {
  assert.match(native, /@CapacitorPlugin\\(name = "UrduDigitClassifier"\\)/);
  assert.match(native, /public\\/models\\/urdu_digit_cnn\\.tflite/);
  assert.match(native, /new Interpreter\\(buffer, new Interpreter\\.Options\\(\\)\\.setNumThreads\\(2\\)\\)/);
});

test('native digit classifier uses the trained 28x28 grayscale input and ten output classes', () => {
  assert.match(native, /float\\[\\]\\[\\]\\[\\]\\[\\] input = new float\\[1\\]\\[28\\]\\[28\\]\\[1\\]/);
  assert.match(native, /resized = Bitmap\\.createScaledBitmap\\(source, 28, 28, true\\)/);
  assert.match(native, /input\\[0\\]\\[y\\]\\[x\\]\\[0\\] = \\(255 - gray\\) \\/ 255\\.0f/);
  assert.match(native, /float\\[\\]\\[\\] probabilities = new float\\[1\\]\\[10\\]/);
  assert.match(native, /result\\.put\\("digit", best\\)/);
  assert.match(native, /result\\.put\\("confidence", probabilities\\[0\\]\\[best\\]\\)/);
  assert.match(native, /model\\.run\\(smokeInput, smokeOutput\\)/);
  assert.match(native, /result\\.put\\("runtimeSmokeTest", true\\)/);
  assert.match(native, /probabilitySum < 0\\.95f \\|\\| probabilitySum > 1\\.05f/);
  assert.match(native, /Float\\.isFinite\\(probability\\)/);
  assert.match(native, /synchronized \\(model\\)/);
  assert.match(native, /finally \\{/);
  assert.match(native, /resized\\.recycle\\(\\)/);
  assert.match(native, /source\\.recycle\\(\\)/);
});

test('Capacitor web entry registers the native Urdu digit plugin', () => {
  assert.match(entry, /registerPlugin\\('UrduDigitClassifier'\\)/);
  assert.match(entry, /window\\.WoodWorkUrduDigitRecognition/);
  assert.match(workflow, /tensorflow-lite:2\\.16\\.1/);
  assert.match(workflow, /UrduDigitClassifierPlugin\\.class/);
});
