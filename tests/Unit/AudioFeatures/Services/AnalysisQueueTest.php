<?php

namespace Tests\Unit\AudioFeatures\Services;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Jobs\AnalyzeSongAudioFeaturesJob;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\AudioFeatures\Models\SongAudioFeature;
use App\AudioFeatures\Services\AnalysisQueue;
use App\Events\MediaScanCompleted;
use App\Models\Song;
use App\Values\Scanning\ScanSummary;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AnalysisQueueTest extends TestCase
{
    private Song $song;

    public function setUp(): void
    {
        parent::setUp();

        Queue::fake();

        $this->song = Song::factory()->createOne();
    }

    private static function enableAnalyzer(): void
    {
        config([
            'audio-features.enabled' => true,
            'audio-features.python_path' => PHP_BINARY,
            'audio-features.queue' => 'analysis',
        ]);
    }

    #[Test]
    public function queueOnlyTheSongsThatStillNeedAnalyzing(): void
    {
        SongAudioFeature::factory()->createOne();
        AudioFeatureAnalysis::factory()->failed()->createOne();
        Song::factory()->asEpisode()->createOne();
        self::enableAnalyzer();

        self::assertSame(1, $this->queue()->queueSongsWithoutFeatures());

        Queue::assertCount(1);
        Queue::assertPushedOn('analysis', AnalyzeSongAudioFeaturesJob::class, $this->isForSong($this->song));
        self::assertSame(AnalysisStatus::PENDING, $this->song->audio_analysis_status);
    }

    #[Test]
    public function queueFailedSongsOnRequest(): void
    {
        AudioFeatureAnalysis::factory()->failed()->for($this->song)->createOne();
        self::enableAnalyzer();

        self::assertSame(1, $this->queue()->queueSongsWithoutFeatures(includeFailed: true));
        self::assertSame(AnalysisStatus::PENDING, $this->song->audio_analysis_status);
    }

    #[Test]
    public function stopAtTheLimit(): void
    {
        Song::factory()->createMany(2);
        self::enableAnalyzer();

        self::assertSame(2, $this->queue()->queueSongsWithoutFeatures(limit: 2));
    }

    #[Test]
    public function neverQueueASongTwiceAtOnce(): void
    {
        self::enableAnalyzer();

        $this->queue()->queueSongsWithoutFeatures();
        $this->queue()->queueSongsWithoutFeatures();

        Queue::assertPushedTimes(AnalyzeSongAudioFeaturesJob::class, 1);
    }

    #[Test]
    public function queueNothingWithoutAnAnalyzer(): void
    {
        self::enableAnalyzer();
        config(['audio-features.python_path' => '/no/such/python']);

        self::assertSame(0, $this->queue()->queueSongsWithoutFeatures());
        Queue::assertNothingPushed();
    }

    #[Test]
    public function queueTheBacklogAfterAScan(): void
    {
        self::enableAnalyzer();

        event(new MediaScanCompleted(ScanSummary::make(
            scanId: 'scan',
            successCount: 0,
            skippedCount: 0,
            errorCount: 0,
        )));

        Queue::assertPushed(AnalyzeSongAudioFeaturesJob::class, $this->isForSong($this->song));
    }

    #[Test]
    public function queueSongsAsTheyAreAdded(): void
    {
        self::enableAnalyzer();

        $newSong = Song::factory()->createOne();
        Song::factory()->asEpisode()->createOne();

        Queue::assertPushedTimes(AnalyzeSongAudioFeaturesJob::class, 1);
        Queue::assertPushed(AnalyzeSongAudioFeaturesJob::class, $this->isForSong($newSong));
    }

    private function queue(): AnalysisQueue
    {
        return app(AnalysisQueue::class);
    }

    private function isForSong(Song $song): callable
    {
        return static fn (AnalyzeSongAudioFeaturesJob $job): bool => $job->uniqueId() === $song->id;
    }
}
