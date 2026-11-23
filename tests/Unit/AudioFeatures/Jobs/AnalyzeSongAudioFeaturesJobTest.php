<?php

namespace Tests\Unit\AudioFeatures\Jobs;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Events\SongAudioFeaturesAnalyzed;
use App\AudioFeatures\Jobs\AnalyzeSongAudioFeaturesJob;
use App\AudioFeatures\Models\SongAudioFeature;
use App\AudioFeatures\Services\AudioFeatureExtractor;
use App\AudioFeatures\Services\SongAnalyzer;
use App\Models\Song;
use Illuminate\Support\Facades\Event;
use Mockery\MockInterface;
use PHPUnit\Framework\Attributes\Test;
use RuntimeException;
use Tests\TestCase;

class AnalyzeSongAudioFeaturesJobTest extends TestCase
{
    private SongAnalyzer|MockInterface $analyzer;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake(SongAudioFeaturesAnalyzed::class);

        $this->analyzer = $this->mock(SongAnalyzer::class);
    }

    #[Test]
    public function analyzeASongWithoutFeatures(): void
    {
        $song = Song::factory()->createOne();
        $this->analyzer->expects('analyzeSong')->with($song);

        $this->app->call([new AnalyzeSongAudioFeaturesJob($song), 'handle']);
    }

    #[Test]
    public function leaveFeaturesThatCameInTheMeantimeAlone(): void
    {
        $song = Song::factory()->createOne();
        SongAudioFeature::factory()->for($song)->createOne();
        $this->analyzer->expects('analyzeSong')->never();

        $this->app->call([new AnalyzeSongAudioFeaturesJob($song), 'handle']);

        self::assertSame(AnalysisStatus::COMPLETED, $song->audio_analysis_status);
    }

    #[Test]
    public function reanalyzeASongOnRequest(): void
    {
        $song = Song::factory()->createOne();
        SongAudioFeature::factory()->for($song)->createOne();
        $this->analyzer->expects('analyzeSong')->with($song);

        $this->app->call([new AnalyzeSongAudioFeaturesJob($song, reanalyze: true), 'handle']);
    }

    #[Test]
    public function recordAndAnnounceAFailure(): void
    {
        $song = Song::factory()->createOne();

        (new AnalyzeSongAudioFeaturesJob($song))->failed(new RuntimeException('Boom'));

        self::assertSame(AnalysisStatus::FAILED, $song->audio_analysis_status);
        Event::assertDispatched(SongAudioFeaturesAnalyzed::class);
    }

    #[Test]
    public function outlastTheAnalyzerButNotTheQueueConnection(): void
    {
        $timeout = (new AnalyzeSongAudioFeaturesJob(Song::factory()->createOne()))->timeout;

        self::assertGreaterThan(AudioFeatureExtractor::TIMEOUT_SECONDS, $timeout);
        self::assertLessThan(config('queue.connections.redis.retry_after'), $timeout);
    }
}
