/**
 * Synthesized audio for the showcase: a soft arpeggio over a kick, so the player has something to play and
 * the visualizer something to draw. No recording is involved.
 */

const SAMPLE_RATE = 11025
const WAV_HEADER_BYTES = 44
const ARPEGGIO_HZ = [220, 277.18, 329.63, 440, 329.63, 277.18]
const BEATS_PER_SECOND = 2

const sampleAt = second => {
  const beat = second * BEATS_PER_SECOND
  const beatPhase = beat % 1
  const note = ARPEGGIO_HZ[Math.floor(beat * 2) % ARPEGGIO_HZ.length]
  const noteEnvelope = Math.exp(-((beat * 2) % 1) * 3)
  const kickEnvelope = Math.exp(-beatPhase * 14)

  const lead = Math.sin(2 * Math.PI * note * second) * noteEnvelope * 0.3
  const bass = Math.sin(2 * Math.PI * 55 * second) * 0.18
  const kick = Math.sin(2 * Math.PI * (48 + 60 * kickEnvelope) * second) * kickEnvelope * 0.45

  return lead + bass + kick
}

const wavsByLength = new Map()

/** A mono 8-bit WAV of the given length in seconds. */
export const renderWav = lengthInSeconds => {
  const cached = wavsByLength.get(lengthInSeconds)

  if (cached) {
    return cached
  }

  const sampleCount = Math.floor(lengthInSeconds * SAMPLE_RATE)
  const wav = Buffer.alloc(WAV_HEADER_BYTES + sampleCount)

  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + sampleCount, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(SAMPLE_RATE, 24)
  wav.writeUInt32LE(SAMPLE_RATE, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(sampleCount, 40)

  for (let i = 0; i < sampleCount; i++) {
    wav[WAV_HEADER_BYTES + i] = Math.round(128 + sampleAt(i / SAMPLE_RATE) * 127)
  }

  wavsByLength.set(lengthInSeconds, wav)

  return wav
}

/** The bars of the seek bar's waveform, as the server would have measured them. */
export const renderWaveform = (songId, barCount = 200) => {
  let seed = [...songId].reduce((total, character) => total + character.codePointAt(0), 0)

  return Array.from({ length: barCount }, (_, i) => {
    seed = (seed * 9301 + 49297) % 233280

    const swell = 0.55 + 0.35 * Math.sin((i / barCount) * Math.PI * 5)

    return Number((swell * (0.5 + (seed / 233280) * 0.5)).toFixed(3))
  })
}
