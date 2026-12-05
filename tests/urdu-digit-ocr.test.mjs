import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function extractFunction(name) {
  const marker = `function ${name}(`;
  const start = app.indexOf(marker);
  assert.notEqual(start, -1, `missing app function: ${name}`);
  const brace = app.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = brace; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return app.slice(start, i + 1);
  }
  throw new Error(`unterminated function: ${name}`);
}

const normalizeNumeralDigits = new Function(`return (${extractFunction('normalizeNumeralDigits')})`)();
const extractSketchNumbers = new Function('normalizeNumeralDigits', `return (${extractFunction('extractSketchNumbers')})`)(normalizeNumeralDigits);
const parseWoodFrameBayWidths = new Function('normalizeNumeralDigits', `return (${extractFunction('parseWoodFrameBayWidths')})`)(normalizeNumeralDigits);
const extractSketchNumberCandidates = new Function('normalizeNumeralDigits', 'extractSketchNumbers', `return (${extractFunction('extractSketchNumberCandidates')})`)(normalizeNumeralDigits, extractSketchNumbers);
const groupSketchProjectionSegments = new Function(`return (${extractFunction('groupSketchProjectionSegments')})`)();
const groupSketchDigitPredictions = new Function(`return (${extractFunction('groupSketchDigitPredictions')})`)();

const readSketchTextStart = app.indexOf('async function readSketchText()');
const readSketchTextEnd = app.indexOf('\nfunction calculateDoorPanelCutSize', readSketchTextStart);
const readSketchTextSource = app.slice(readSketchTextStart, readSketchTextEnd);

test('Text OCR errors fall through to the standalone Urdu digit model', () => {
  assert.match(readSketchTextSource, /if\(hasTextOcr\)\s*\{\s*try\s*\{/);
  assert.match(readSketchTextSource, /catch\(textOcrError\)/);
  assert.match(readSketchTextSource, /if\(!numbers\.length\)\s*\{\s*try\s*\{/);
  assert.match(readSketchTextSource, /recognizeUrduDigitsFromSketch\(file\)/);
});

test('Urdu Persian, Arabic and Western digits normalize to Western numerals', () => {
  assert.equal(normalizeNumeralDigits('۱۲۳'), '123');
  assert.equal(normalizeNumeralDigits('١٢٣'), '123');
  assert.equal(normalizeNumeralDigits('123'), '123');
  assert.equal(normalizeNumeralDigits('۱۶، ١٨، 15'), '16، 18، 15');
});

test('sketch OCR number extraction preserves multi-digit measurements', () => {
  assert.deepEqual(extractSketchNumbers('۱۲۳ × ۴۸'), ['123', '48']);
  assert.deepEqual(extractSketchNumbers('16،18،15'), ['16', '18', '15']);
  assert.deepEqual(extractSketchNumbers('١٦ / ۱۸ / 15'), ['16', '18', '15']);
  assert.equal(normalizeNumeralDigits('۶۷٫۵'), '67.5');
  assert.deepEqual(extractSketchNumbers('۶۷٫۵'), ['67.5']);
});

test('wooden chowkhat bay widths accept measured sections that add to total width', () => {
  assert.deepEqual(parseWoodFrameBayWidths('۱۶، ۱۸، ۱۵', 3, 49), [16, 18, 15]);
  assert.deepEqual(parseWoodFrameBayWidths('16 18 15', 3, 49), [16, 18, 15]);
  assert.equal(parseWoodFrameBayWidths('16،18،14', 3, 49), null);
  assert.equal(parseWoodFrameBayWidths('16،18', 3, 49), null);
});


test('OCR candidate extraction joins split digits and keeps separate measurements', () => {
  const split123 = { blocks: [{ lines: [{ text: '۱۲۳', boundingBox: { left: 1, top: 2, right: 30, bottom: 12 }, elements: [
    { text: '۱', boundingBox: { left: 1, top: 2, right: 8, bottom: 12 } },
    { text: '۲', boundingBox: { left: 9, top: 2, right: 18, bottom: 12 } },
    { text: '۳', boundingBox: { left: 19, top: 2, right: 30, bottom: 12 } }
  ] }] }] };
  assert.deepEqual(extractSketchNumberCandidates(split123).map(item => item.value), ['123']);

  const separate = { blocks: [{ lines: [{ text: '۱۶، ۱۸، ۱۵', elements: [
    { text: '۱۶' }, { text: '۱۸' }, { text: '۱۵' }
  ] }] }] };
  assert.deepEqual(extractSketchNumberCandidates(separate).map(item => item.value), ['16', '18', '15']);

  const mixedSplit = { blocks: [{ lines: [{ text: '۱۲۳، ۴۸', boundingBox: { left: 0, top: 0, right: 60, bottom: 12 }, elements: [
    { text: '۱', boundingBox: { left: 0, top: 0, right: 8, bottom: 12 } },
    { text: '۲', boundingBox: { left: 9, top: 0, right: 17, bottom: 12 } },
    { text: '۳', boundingBox: { left: 18, top: 0, right: 26, bottom: 12 } },
    { text: '۴۸', boundingBox: { left: 35, top: 0, right: 55, bottom: 12 } }
  ] }] }] };
  const grouped = extractSketchNumberCandidates(mixedSplit);
  assert.deepEqual(grouped.map(item => item.value), ['123', '48']);
  assert.deepEqual(grouped[0].box, { left: 0, top: 0, right: 26, bottom: 12 });
});

test('sketch projection segmentation groups nearby ink columns but separates number gaps', () => {
  assert.deepEqual(
    groupSketchProjectionSegments([0, 3, 4, 0, 0, 2, 5, 0, 0, 0, 4, 4, 0], 1, 1),
    [{ start: 1, end: 2 }, { start: 5, end: 6 }, { start: 10, end: 11 }]
  );
  assert.deepEqual(groupSketchProjectionSegments([0, 1, 0, 1, 0], 1, 1), [{ start: 1, end: 3 }]);
});

test('digit sequence grouping joins close digits and rejects low-confidence crops', () => {
  const digits = [
    { digit: '1', confidence: 0.91, box: { left: 10, top: 2, right: 17, bottom: 22 } },
    { digit: '2', confidence: 0.88, box: { left: 20, top: 2, right: 28, bottom: 22 } },
    { digit: '3', confidence: 0.86, box: { left: 31, top: 2, right: 39, bottom: 22 } },
    { digit: '4', confidence: 0.92, box: { left: 70, top: 2, right: 78, bottom: 22 } }
  ];
  const grouped = groupSketchDigitPredictions(digits, 20);
  assert.deepEqual(grouped.map(item => item.value), ['123', '4']);
  assert.equal(grouped[0].confidence, 0.86);
  assert.deepEqual(grouped[0].box, { left: 10, top: 2, right: 39, bottom: 22 });
  assert.deepEqual(groupSketchDigitPredictions([
    { digit: '7', confidence: 0.49, box: { left: 0, top: 0, right: 8, bottom: 20 } }
  ], 20), []);
  assert.deepEqual(groupSketchDigitPredictions([
    { digit: '7', confidence: 0.69, box: { left: 0, top: 0, right: 8, bottom: 20 } }
  ], 20), []);
  assert.deepEqual(groupSketchDigitPredictions([
    { digit: '3', confidence: 0.86, box: { left: 31, top: 2, right: 39, bottom: 22 } },
    { digit: '1', confidence: 0.91, box: { left: 10, top: 2, right: 17, bottom: 22 } },
    { digit: '2', confidence: 0.88, box: { left: 20, top: 2, right: 28, bottom: 22 } }
  ], 20).map(item => item.value), ['123']);
  assert.deepEqual(groupSketchDigitPredictions([
    { digit: '12', confidence: 0.99, box: { left: 0, top: 0, right: 8, bottom: 20 } },
    { digit: '4', confidence: 0.99, box: { left: 10, top: 0, right: 18, bottom: 20 } },
    { digit: '5', confidence: 1.2, box: { left: 20, top: 0, right: 28, bottom: 20 } },
    { digit: '6', confidence: 0.9, box: { left: 30, top: 0, right: 30, bottom: 20 } }
  ], 20).map(item => item.value), ['4']);
});

test('sketch measurements always require owner confirmation before calculation', () => {
  const calculateStart = app.indexOf('function calculate(){');
  const calculateEnd = app.indexOf('\\nfunction ', calculateStart + 1);
  const calculateSource = app.slice(calculateStart, calculateEnd);
  assert.match(calculateSource, /dimensionMode'\)\.value==='sketch'&&!\$\('dimensionsConfirmed'\)\.checked/);
  assert.match(calculateSource, /تمام پیمائش دیکھ کر تصدیق کریں/);

  const assignmentStart = app.indexOf('function applySketchNumberAssignments(){');
  const assignmentEnd = app.indexOf('\\nasync function makeEnhancedSketchOcrImage', assignmentStart);
  const assignmentSource = app.slice(assignmentStart, assignmentEnd);
  assert.match(assignmentSource, /\$\('dimensionsConfirmed'\)\.checked=false/);

  const previewStart = app.indexOf('function previewSketch(file)');
  const previewEnd = app.indexOf('\\nfunction normalizeNumeralDigits', previewStart);
  const previewSource = app.slice(previewStart, previewEnd);
  assert.match(previewSource, /dimensionsConfirmed'\)\.checked=false/);
});

test('sketch number assignment exposes model confidence without presenting it as accuracy', () => {
  const renderStart = app.indexOf('function renderSketchNumberAssignments(');
  const renderEnd = app.indexOf('\\nfunction applySketchNumberAssignments(', renderStart);
  const renderSource = app.slice(renderStart, renderEnd);
  assert.match(renderSource, /candidateDetails=\[\]/);
  assert.match(renderSource, /ماڈل confidence/);
  assert.match(renderSource, /درستگی کی ضمانت نہیں/);
  assert.match(readSketchTextSource, /renderSketchNumberAssignments\(numbers,geometryHints,positioned\)/);
});


test('OCR confidence details stay paired with the number list selected from each OCR path', () => {
  const cnnStart = readSketchTextSource.indexOf('const cnn=await recognizeUrduDigitsFromSketch(file)');
  const cnnEnd = readSketchTextSource.indexOf('usedUrduDigitModel=true', cnnStart);
  const cnnBranch = readSketchTextSource.slice(cnnStart, cnnEnd);
  assert.ok(cnnBranch.indexOf('positioned=cnn.candidates') < cnnBranch.indexOf('numbers=cnn.candidates.map(item=>item.value)'));

  const enhancedStart = readSketchTextSource.indexOf('if(enhancedNumbers.length>numbers.length)');
  const enhancedEnd = readSketchTextSource.indexOf('usedUrduDigitModel=false', enhancedStart);
  const enhancedBranch = readSketchTextSource.slice(enhancedStart, enhancedEnd);
  assert.ok(enhancedBranch.indexOf('numbers=enhancedNumbers') < enhancedBranch.indexOf('positioned=extractSketchNumberCandidates(bestResult)'));

  assert.match(readSketchTextSource, /renderSketchNumberAssignments\(numbers,geometryHints,positioned\)/);
  assert.match(readSketchTextSource, /finally\{button\.disabled=false/);
});
