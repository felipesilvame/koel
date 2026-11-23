<?php

namespace Tests\Feature\AudioFeatures;

use App\AudioFeatures\Jobs\AnalyzeSongAudioFeaturesJob;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\Models\Song;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AnalyzeMissingFeaturesCommandTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        Queue::fake();
    }

    private static function enableAnalyzer(): void
    {
        config([
            'audio-features.enabled' => true,
            'audio-features.python_path' => PHP_BINARY,
        ]);
    }

    #[Test]
    public function queueUpToTheLimit(): void
    {
        Song::factory()->createMany(3);
        self::enableAnalyzer();

        $this
            ->artisan('koel:analyze-missing-features', ['--limit' => 2])
            ->expectsOutput('Queued 2 songs of the 3 without audio features.')
            ->assertSuccessful();

        Queue::assertPushedTimes(AnalyzeSongAudioFeaturesJob::class, 2);
    }

    #[Test]
    public function queueEverythingWithoutALimit(): void
    {
        Song::factory()->createMany(3);
        self::enableAnalyzer();

        $this->artisan('koel:analyze-missing-features', ['--limit' => 0])->assertSuccessful();

        Queue::assertPushedTimes(AnalyzeSongAudioFeaturesJob::class, 3);
    }

    #[Test]
    public function retryFailedSongsOnRequest(): void
    {
        AudioFeatureAnalysis::factory()->failed()->createOne();
        self::enableAnalyzer();

        $this
            ->artisan('koel:analyze-missing-features')
            ->expectsOutput('Every song that can be analyzed already has audio features.')
            ->assertSuccessful();

        $this->artisan('koel:analyze-missing-features', ['--retry-failed' => true])->assertSuccessful();

        Queue::assertPushedTimes(AnalyzeSongAudioFeaturesJob::class, 1);
    }

    #[Test]
    public function failWithoutAnAnalyzer(): void
    {
        $this->artisan('koel:analyze-missing-features')->assertFailed();

        Queue::assertNothingPushed();
    }
}
