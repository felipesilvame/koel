#!/usr/bin/env python3
"""Measure the acoustic features of an audio file and print them as JSON.

    /opt/koel-mir-venv/bin/python scripts/analyze_track.py song.flac

The features are on the scales of Spotify's dataset. Essentia measures the signal and runs the models, and
the functions up to `measure_features()` bring what it finds to those scales. Their constants were set by
hand against well-known songs, so take the results as estimates.

Set up the environment with scripts/audio-features/install.sh.
"""

import argparse
import json
import math
import os
import sys

DEFAULT_MODELS_DIR = "/opt/koel-mir-venv/models"
DEFAULT_THREADS = 4
NICENESS = 10

# Essentia's loudness filter diverges on high-resolution audio, so everything is measured at this rate.
SAMPLE_RATE = 44100
MODEL_SAMPLE_RATE = 16000
MAX_SECONDS = 600
MIN_MODEL_SECONDS = 5

SILENCE_LUFS = -70.0
MIN_TEMPO, MAX_TEMPO = 40, 250
MIN_BEAT_CONFIDENCE = 0.2
MIN_KEY_STRENGTH = 0.5

PITCH_CLASSES = {
    "C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
    "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11,
}  # fmt: skip

# Indices of AudioSet classes in what YAMNet predicts.
SPEECH_CLASSES = [0, 3, 31]  # Speech; narration, monologue; rapping
AUDIENCE_CLASSES = [61, 62, 64]  # Cheering; applause; crowd. Claps and whoops are common in studio pop.
LOUDEST_AUDIENCE_WINDOWS = 10


def clamp(value, low=0.0, high=1.0):
    return min(high, max(low, value)) if math.isfinite(value) else low


def sigmoid(value):
    return 1 / (1 + math.exp(-value))


def scale_loudness(lufs):
    return round(clamp(lufs, SILENCE_LUFS, 5.0), 2)


def scale_tempo(bpm, confidence):
    detected = confidence >= MIN_BEAT_CONFIDENCE and MIN_TEMPO <= bpm <= MAX_TEMPO

    return round(bpm, 2) if detected else 0.0


def scale_key(note, scale, strength):
    detected = strength >= MIN_KEY_STRENGTH

    return (PITCH_CLASSES[note] if detected else -1), int(scale == "major")


def scale_danceability(fluctuation, tempo):
    """Detrended fluctuation analysis gives about 0.8 without a steady beat, and over 1.5 with a strong one."""
    return clamp(1 - math.exp(-2.8 * (fluctuation - 0.815))) if tempo > 0 else 0.0


def scale_energy(arousal, lufs):
    loudness = clamp((lufs + 23) / 18)

    return clamp(0.8 * sigmoid(1.2 * (arousal - 5)) + 0.2 * loudness)


def scale_valence(valence):
    return clamp(sigmoid(1.5 * (valence - 5.3)))


def scale_acousticness(probability):
    return clamp(probability) ** 2


def scale_instrumentalness(probability):
    return clamp(probability) ** 1.5


def scale_speechiness(speech_probability):
    return math.sqrt(clamp(speech_probability))


def scale_liveness(audience_probability):
    """Music drowns the audience out, so a little of it already says a lot."""
    audience = max(0.0, audience_probability)

    return clamp(audience / (audience + 0.02))


def load_channels(path):
    import essentia.standard as es

    channels = [
        es.EasyLoader(filename=path, sampleRate=SAMPLE_RATE, endTime=MAX_SECONDS, downmix=side)()
        for side in ("left", "right")
    ]

    length = min(len(channel) for channel in channels)

    if length == 0:
        raise RuntimeError("The file has no audio.")

    return [channel[:length] for channel in channels]


def measure_lufs(left, right):
    import essentia.standard as es
    import numpy as np

    stereo = np.ascontiguousarray(np.stack([left, right], axis=1))

    return float(es.LoudnessEBUR128(sampleRate=SAMPLE_RATE)(stereo)[2])


def measure_signal(left, right):
    import essentia.standard as es

    mono = (left + right) / 2
    bpm, _, beat_confidence, _, _ = es.RhythmExtractor2013(method="multifeature")(mono)
    fluctuation, _ = es.Danceability()(mono)
    note, scale, key_strength = es.KeyExtractor(profileType="edma")(mono)

    return {
        "lufs": measure_lufs(left, right),
        "bpm": float(bpm),
        "beat_confidence": float(beat_confidence),
        "fluctuation": float(fluctuation),
        "note": note,
        "scale": scale,
        "key_strength": float(key_strength),
    }


def resample_for_models(left, right):
    import essentia.standard as es
    import numpy as np

    mono = (left + right) / 2
    audio = es.Resample(inputSampleRate=SAMPLE_RATE, outputSampleRate=MODEL_SAMPLE_RATE, quality=4)(mono)
    repeats = math.ceil(MIN_MODEL_SECONDS * MODEL_SAMPLE_RATE / len(audio))

    return np.tile(audio, repeats) if repeats > 1 else audio


def run_models(audio, models_dir):
    """Patches don't overlap and batches are small: it halves the time, and the memory, for the same averages."""
    import essentia.standard as es
    import numpy as np

    def model(name):
        return os.path.join(models_dir, f"{name}.pb")

    def classify(name, output, embeddings):
        head = es.TensorflowPredict2D(graphFilename=model(name), output=output)

        return head(embeddings).mean(axis=0)

    effnet = es.TensorflowPredictEffnetDiscogs(
        graphFilename=model("discogs-effnet-bs1-1"), output="PartitionedCall:1", batchSize=1, patchHopSize=128
    )(audio)

    musicnn = es.TensorflowPredictMusiCNN(
        graphFilename=model("msd-musicnn-1"), output="model/dense/BiasAdd", batchSize=4, patchHopSize=187
    )(audio)

    sounds = es.TensorflowPredictVGGish(
        graphFilename=model("audioset-yamnet-1"), input="melspectrogram", output="activations"
    )(audio)

    # The model's metadata says (valence, arousal), but it's the other way around: over 65 songs, the first
    # output follows emoMusic's arousal (r = 0.90) and the mood_relaxed classifier (r = -0.89), and not
    # emoMusic's valence (r = 0.08), which the second one follows (r = 0.66).
    arousal, valence = classify("deam-msd-musicnn-2", "model/Identity", musicnn)

    audience = np.sort(sounds[:, AUDIENCE_CLASSES].sum(axis=1))[-LOUDEST_AUDIENCE_WINDOWS:]

    return {
        "arousal": float(arousal),
        "valence": float(valence),
        "acoustic": float(classify("mood_acoustic-discogs-effnet-1", "model/Softmax", effnet)[0]),
        "instrumental": float(classify("voice_instrumental-discogs-effnet-1", "model/Softmax", effnet)[0]),
        "speech": float(sounds[:, SPEECH_CLASSES].max(axis=1).mean()),
        "audience": float(audience.mean()),
    }


def scale_features(signal, predictions):
    key, mode = scale_key(signal["note"], signal["scale"], signal["key_strength"])
    lufs = scale_loudness(signal["lufs"])
    silent = lufs == SILENCE_LUFS
    tempo = 0.0 if silent else scale_tempo(signal["bpm"], signal["beat_confidence"])

    ratios = {
        "danceability": scale_danceability(signal["fluctuation"], tempo),
        "energy": 0.0 if silent else scale_energy(predictions["arousal"], lufs),
        "valence": scale_valence(predictions["valence"]),
        "acousticness": scale_acousticness(predictions["acoustic"]),
        "instrumentalness": scale_instrumentalness(predictions["instrumental"]),
        "liveness": scale_liveness(predictions["audience"]),
        "speechiness": scale_speechiness(predictions["speech"]),
    }

    return {
        **{name: round(value, 4) for name, value in ratios.items()},
        "tempo": tempo,
        "loudness": lufs,
        "key": key,
        "mode": mode,
    }


def measure_features(path, models_dir):
    left, right = load_channels(path)
    predictions = run_models(resample_for_models(left, right), models_dir)

    return scale_features(measure_signal(left, right), predictions)


def limit_resources(threads):
    """Must run before Essentia is imported, as that starts TensorFlow."""
    os.nice(NICENESS)

    for variable in ("TF_NUM_INTRAOP_THREADS", "TF_NUM_INTEROP_THREADS", "OMP_NUM_THREADS"):
        os.environ[variable] = str(threads)

    os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
    os.environ["CUDA_VISIBLE_DEVICES"] = "-1"


def silence_essentia():
    import essentia

    essentia.log.infoActive = False
    essentia.log.warningActive = False


def reserve_stdout():
    """Libraries may print to stdout, which is for the result alone, so anything else goes to stderr."""
    result = os.fdopen(os.dup(sys.stdout.fileno()), "w")
    os.dup2(sys.stderr.fileno(), sys.stdout.fileno())

    return result


def parse_arguments():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("path", help="the audio file")
    parser.add_argument("--models", default=DEFAULT_MODELS_DIR, help="the directory of the models")
    parser.add_argument("--threads", type=int, default=DEFAULT_THREADS, help="how many threads the models use")

    return parser.parse_args()


def main():
    arguments = parse_arguments()
    result = reserve_stdout()
    limit_resources(arguments.threads)

    try:
        silence_essentia()
        features = measure_features(arguments.path, arguments.models)
    except Exception as error:
        print(f"{type(error).__name__}: {error}", file=sys.stderr)

        return 1

    with result:
        json.dump(features, result, allow_nan=False)

    return 0


if __name__ == "__main__":
    sys.exit(main())
