import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TONIC_MIDI,
  getKeyboardRange,
  getNoteLabel,
  isMidiInRaga,
  midiToFrequency,
  parseSongLineTokens,
  resolveNoteTokenToEvent,
} from './harmoniumTheory';

test('midiToFrequency produces accurate standard pitch frequencies', () => {
  assert.ok(Math.abs(midiToFrequency(69) - 440) < 0.001);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.01);
  assert.ok(Math.abs(midiToFrequency(72) - 523.2511) < 0.01);
  assert.ok(Math.abs(midiToFrequency(48) - 130.8128) < 0.01);
});

test('getKeyboardRange returns exact 2, 3, and 4 octave harmonium spans', () => {
  const two = getKeyboardRange(2);
  assert.equal(two.endMidi - two.startMidi + 1, 25);

  const three = getKeyboardRange(3);
  assert.equal(three.endMidi - three.startMidi + 1, 37);

  const four = getKeyboardRange(4);
  assert.equal(four.endMidi - four.startMidi + 1, 49);
});

test('getNoteLabel clearly distinguishes Mandra, Madhya, and Tar Sa (Boro Sa) and follows transpose', () => {
  const mandraSa = getNoteLabel(DEFAULT_TONIC_MIDI - 12, 0, 'sargam', 'bn');
  const madhyaSa = getNoteLabel(DEFAULT_TONIC_MIDI, 0, 'sargam', 'bn');
  const tarSa = getNoteLabel(DEFAULT_TONIC_MIDI + 12, 0, 'sargam', 'bn');

  assert.equal(mandraSa.isTonic, true);
  assert.equal(madhyaSa.isTonic, true);
  assert.equal(tarSa.isTonic, true);
  assert.match(mandraSa.sargamBn, /মন্দ্র/);
  assert.match(madhyaSa.sargamBn, /মধ্য/);
  assert.match(tarSa.sargamBn, /তার সা \(বড় সা\)/);

  // Transposing +2 moves tonic Sa from C4 (60) to D4 (62)
  const shiftedSa = getNoteLabel(62, 2, 'sargam', 'bn');
  assert.equal(shiftedSa.isTonic, true);
  assert.equal(shiftedSa.western, 'D4');

  const westernLabel = getNoteLabel(60, 0, 'western', 'en');
  assert.equal(westernLabel.compact, 'C4');
});

test('isMidiInRaga matches classical Hindustani/Bengali raga pitch classes accurately', () => {
  // Bilawal: all shuddha swaras (C, D, E, F, G, A, B)
  assert.equal(isMidiInRaga(60, 0, 'bilawal'), true); // Sa
  assert.equal(isMidiInRaga(65, 0, 'bilawal'), true); // shuddha Ma
  assert.equal(isMidiInRaga(66, 0, 'bilawal'), false); // tivra Ma

  // Yaman: uses tivra Ma (6) instead of shuddha Ma (5)
  assert.equal(isMidiInRaga(65, 0, 'yaman'), false);
  assert.equal(isMidiInRaga(66, 0, 'yaman'), true);

  // Bhupali: pentatonic S R G P D (omits Ma and Ni)
  assert.equal(isMidiInRaga(64, 0, 'bhupali'), true);
  assert.equal(isMidiInRaga(65, 0, 'bhupali'), false);
  assert.equal(isMidiInRaga(71, 0, 'bhupali'), false);

  // Malkauns: pentatonic S g M d n (omits Re and Pa)
  assert.equal(isMidiInRaga(63, 0, 'malkauns'), true); // komal Ga
  assert.equal(isMidiInRaga(62, 0, 'malkauns'), false); // Re omitted
  assert.equal(isMidiInRaga(67, 0, 'malkauns'), false); // Pa omitted

  // Bhairavi: S r g M P d n
  assert.equal(isMidiInRaga(61, 0, 'bhairavi'), true);
  assert.equal(isMidiInRaga(68, 0, 'bhairavi'), true);
  assert.equal(isMidiInRaga(64, 0, 'bhairavi'), false);
});

test('parseSongLineTokens handles ASCII, Bengali, octaves, beats, holds, rests, and bar lines', () => {
  const asciiEvents = parseSongLineTokens("S:1.5 r R g G M# P:2 | N, S' - .", 0);
  assert.equal(asciiEvents.length, 11);
  assert.equal(asciiEvents[0].midi, 60);
  assert.equal(asciiEvents[0].beats, 1.5);
  assert.equal(asciiEvents[4].midi, 64); // Ga
  assert.equal(asciiEvents[5].midi, 66); // tivra Ma
  assert.equal(asciiEvents[6].midi, 67); // Pa
  assert.equal(asciiEvents[6].beats, 2);
  assert.equal(asciiEvents[7].midi, 59); // mandra Ni (60+11-12)
  assert.equal(asciiEvents[8].midi, 72); // tar Sa
  assert.equal(asciiEvents[9].midi, null);
  assert.equal(asciiEvents[9].isHold, true);
  assert.equal(asciiEvents[10].midi, null);
  assert.equal(asciiEvents[10].isHold, false);

  // Bengali swaras with octave prefixes
  const bnEvents = parseSongLineTokens('মন্দ্র-সা সা গা মা♯ তার-সা:2', 2);
  assert.equal(bnEvents.length, 5);
  assert.equal(bnEvents[0].midi, 50); // mandra Sa at +2 (62-12)
  assert.equal(bnEvents[1].midi, 62); // madhya Sa at +2
  assert.equal(bnEvents[3].midi, 68); // tivra Ma at +2 (62+6)
  assert.equal(bnEvents[4].midi, 74); // tar Sa at +2
  assert.equal(bnEvents[4].beats, 2);

  // Bar separator ignored
  assert.equal(resolveNoteTokenToEvent('|', 0), null);
});
