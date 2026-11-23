<?php

return [
    'enabled' => (bool) env('AUDIO_FEATURES_ENABLED', false),

    // The Python interpreter that has Essentia installed, and the models it analyzes songs with.
    'python_path' => env('AUDIO_FEATURES_PYTHON_PATH') ?: '/opt/koel-mir-venv/bin/python',
    'models_path' => env('AUDIO_FEATURES_MODELS_PATH') ?: '/opt/koel-mir-venv/models',

    // Analyzing is CPU-bound, so it has a queue, and a worker, of its own.
    'queue' => env('AUDIO_FEATURES_QUEUE') ?: 'audio-analysis',
];
