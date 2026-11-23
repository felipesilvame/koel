<?php

declare(strict_types=1);

namespace App\AudioFeatures\Services;

use App\AudioFeatures\Exceptions\AudioFeatureExtractionException;
use App\AudioFeatures\Values\AudioFeatures;
use Illuminate\Container\Attributes\Config;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/**
 * Runs the Python analyzer, which does the actual signal processing, on an audio file.
 */
class AudioFeatureExtractor
{
    public const int TIMEOUT_SECONDS = 100;

    public function __construct(
        #[Config('audio-features.enabled')]
        private readonly bool $enabled = false,
        #[Config('audio-features.python_path')]
        private readonly string $pythonPath = '',
        #[Config('audio-features.models_path')]
        private readonly string $modelsPath = '',
    ) {}

    public function isAvailable(): bool
    {
        return $this->enabled && is_executable($this->pythonPath);
    }

    public function extractFromFile(string $filePath): AudioFeatures
    {
        $result = Process::timeout(self::TIMEOUT_SECONDS)->run([
            $this->pythonPath,
            base_path('scripts/analyze_track.py'),
            '--models',
            $this->modelsPath,
            $filePath,
        ]);

        throw_if($result->failed(), AudioFeatureExtractionException::analyzerFailed($result->errorOutput()));

        return self::parseOutput($result->output());
    }

    private static function parseOutput(string $output): AudioFeatures
    {
        try {
            $features = Validator::make(
                (array) json_decode($output, associative: true),
                AudioFeatures::rules(),
            )->validate();
        } catch (ValidationException $e) {
            throw AudioFeatureExtractionException::unusableOutput($e->getMessage());
        }

        return AudioFeatures::fromArray($features);
    }
}
