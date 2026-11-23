"""Run with: python3 -m unittest discover tests/Python"""

import math
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))

import analyze_track  # noqa: E402


class ScalingTest(unittest.TestCase):
    signal = {
        "lufs": -11.0,
        "bpm": 116.0149,
        "beat_confidence": 3.3,
        "fluctuation": 1.63,
        "note": "B",
        "scale": "minor",
        "key_strength": 0.82,
    }

    predictions = {
        "arousal": 6.24,
        "valence": 6.61,
        "acoustic": 0.24,
        "instrumental": 0.22,
        "speech": 0.002,
        "audience": 0.0004,
    }

    def scale(self, signal=None, predictions=None):
        return analyze_track.scale_features(
            {**self.signal, **(signal or {})}, {**self.predictions, **(predictions or {})}
        )

    def test_scales_a_dance_track(self):
        features = self.scale()

        self.assertEqual(features["tempo"], 116.01)
        self.assertEqual(features["loudness"], -11.0)
        self.assertEqual((features["key"], features["mode"]), (11, 0))

        for name in ("danceability", "energy", "valence"):
            self.assertGreater(features[name], 0.75, name)

        for name in ("acousticness", "instrumentalness", "liveness", "speechiness"):
            self.assertLess(features[name], 0.15, name)

    def test_reports_no_tempo_for_an_unconvincing_or_impossible_beat(self):
        for signal in ({"beat_confidence": 0.0}, {"bpm": 738.28}):
            features = self.scale(signal)

            self.assertEqual(features["tempo"], 0)
            self.assertEqual(features["danceability"], 0)

    def test_reports_no_key_when_none_stands_out(self):
        self.assertEqual(self.scale({"key_strength": 0.36})["key"], -1)

    def test_understands_every_note_the_key_extractor_names(self):
        for note in ("A", "Bb", "B", "C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab"):
            self.assertIn(self.scale({"note": note})["key"], range(12))

    def test_survives_silence(self):
        for lufs in (-70.0, -math.inf, math.inf, math.nan):
            features = self.scale({"lufs": lufs, "bpm": 738.28, "beat_confidence": 4.2})

            self.assertEqual(features["loudness"], analyze_track.SILENCE_LUFS)
            self.assertEqual((features["tempo"], features["danceability"], features["energy"]), (0, 0, 0))

    def test_keeps_ratios_within_bounds(self):
        extremes = [
            ({"fluctuation": 280.0, "lufs": 3.0}, dict.fromkeys(self.predictions, 9.0)),
            ({"fluctuation": 0.0, "lufs": -60.0}, dict.fromkeys(self.predictions, -1.0)),
            ({"fluctuation": math.nan}, dict.fromkeys(self.predictions, math.nan)),
        ]

        for signal, predictions in extremes:
            features = self.scale(signal, predictions)

            for name in features.keys() - {"tempo", "loudness", "key", "mode"}:
                self.assertTrue(0 <= features[name] <= 1, (name, features[name]))

    def test_ranks_live_recordings_above_studio_ones(self):
        self.assertGreater(analyze_track.scale_liveness(0.043), 0.6)
        self.assertLess(analyze_track.scale_liveness(0.0015), 0.15)


if __name__ == "__main__":
    unittest.main()
