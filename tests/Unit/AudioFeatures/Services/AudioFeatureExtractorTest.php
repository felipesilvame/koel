<?php

namespace Tests\Unit\AudioFeatures\Services;

use App\AudioFeatures\Exceptions\AudioFeatureExtractionException;
use App\AudioFeatures\Services\AudioFeatureExtractor;
use App\AudioFeatures\Values\AudioFeatures;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Process;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AudioFeatureExtractorTest extends TestCase
{
    private const array PAYLOAD = [
        'danceability' => 0.8123,
        'energy' => 0.7,
        'valence' => 1,
        'tempo' => 115.98,
        'loudness' => -11.71,
        'key' => 11,
        'mode' => 0,
        'acousticness' => 0.24,
        'instrumentalness' => 0,
        'liveness' => 0.11,
        'speechiness' => 0.03,
    ];

    #[Test]
    public function extractFeatures(): void
    {
        Process::fake(['*' => Process::result(output: json_encode(self::PAYLOAD))]);

        $features = self::makeExtractor()->extractFromFile('/music/blink‐182/It\'s "here".flac');

        self::assertEquals(AudioFeatures::fromArray(self::PAYLOAD), $features);

        Process::assertRan(
            static fn (PendingProcess $process): bool => (
                $process->command === [
                    '/venv/bin/python',
                    base_path('scripts/analyze_track.py'),
                    '--models',
                    '/venv/models',
                    '/music/blink‐182/It\'s "here".flac',
                ]
            ),
        );
    }

    #[Test]
    public function throwWhenTheAnalyzerFails(): void
    {
        Process::fake(['*' => Process::result(errorOutput: 'Could not decode the file', exitCode: 1)]);

        $this->expectException(AudioFeatureExtractionException::class);
        $this->expectExceptionMessage('Could not decode the file');

        self::makeExtractor()->extractFromFile('/music/song.mp3');
    }

    /** @return array<string, array{string}> */
    public static function provideUnusableOutput(): array
    {
        return [
            'not JSON' => ['Traceback (most recent call last)'],
            'a missing metric' => [json_encode(array_diff_key(self::PAYLOAD, ['valence' => true]))],
            'a ratio above 1' => [json_encode([...self::PAYLOAD, 'energy' => 1.2])],
            'an impossible key' => [json_encode([...self::PAYLOAD, 'key' => 12])],
        ];
    }

    #[Test]
    #[DataProvider('provideUnusableOutput')]
    public function throwOnUnusableOutput(string $output): void
    {
        Process::fake(['*' => Process::result(output: $output)]);

        $this->expectException(AudioFeatureExtractionException::class);
        $this->expectExceptionMessage('unusable output');

        self::makeExtractor()->extractFromFile('/music/song.mp3');
    }

    #[Test]
    public function availableOnlyWhenEnabledWithAWorkingInterpreter(): void
    {
        self::assertTrue((new AudioFeatureExtractor(enabled: true, pythonPath: PHP_BINARY))->isAvailable());
        self::assertFalse((new AudioFeatureExtractor(enabled: false, pythonPath: PHP_BINARY))->isAvailable());
        self::assertFalse((new AudioFeatureExtractor(enabled: true, pythonPath: '/no/such/python'))->isAvailable());
    }

    private static function makeExtractor(): AudioFeatureExtractor
    {
        return new AudioFeatureExtractor(enabled: true, pythonPath: '/venv/bin/python', modelsPath: '/venv/models');
    }
}
