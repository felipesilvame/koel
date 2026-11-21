<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamPlaybackSynced;
use App\Jam\Events\JamQueueUpdated;
use App\Jam\Http\Resources\JamPlaybackStateResource;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Song;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Event;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class JamPlaybackTest extends TestCase
{
    private JamSession $session;

    /** @var Collection<int, Song> */
    private Collection $songs;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamPlaybackSynced::class, JamQueueUpdated::class]);
        $this->freezeTime();

        $this->session = JamSession::factory()->createOne();
        $this->songs = Song::factory()->createMany(3);
    }

    #[Test]
    public function playQueuesTheSongAfterTheCurrentOne(): void
    {
        [$first, $second, $third] = $this->songs;
        $this->seedState([$first->id, $second->id], currentSongId: $first->id, isPlaying: true);

        $this
            ->control(['action' => 'play', 'song_id' => $third->id])
            ->assertOk()
            ->assertJsonStructure(JamPlaybackStateResource::JSON_STRUCTURE)
            ->assertJsonPath('current_song_id', $third->id)
            ->assertJsonPath('is_playing', true)
            ->assertJsonPath('position_ms', 0);

        self::assertSame([$first->id, $third->id, $second->id], $this->state()->queue->songIds);
        Event::assertDispatched(JamQueueUpdated::class);
        Event::assertDispatched(JamPlaybackSynced::class);
    }

    #[Test]
    public function pauseKeepsThePositionTheSongHadReached(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true, positionMs: 1_000);
        $this->travel(2)->seconds();

        $this->control(['action' => 'pause'])->assertJsonPath('is_playing', false)->assertJsonPath(
            'position_ms',
            3_000,
        );
    }

    #[Test]
    public function resumeStartsTheFirstSongWhenNothingIsCurrent(): void
    {
        $this->seedState($this->songIds());

        $this->control(['action' => 'resume'])->assertJsonPath('current_song_id', $this->songs[0]->id)->assertJsonPath(
            'is_playing',
            true,
        );
    }

    #[Test]
    public function seekMovesThePlayingSong(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true);

        $this->control(['action' => 'seek', 'position_ms' => 42_000])->assertJsonPath(
            'position_ms',
            42_000,
        )->assertJsonPath('is_playing', true);
    }

    #[Test]
    public function seekNeedsAPosition(): void
    {
        $this->control(['action' => 'seek'])->assertJsonValidationErrors('position_ms');
    }

    #[Test]
    public function nextStopsAtTheEndOfTheQueue(): void
    {
        $this->seedState([$this->songs[0]->id, $this->songs[1]->id], currentSongId: $this->songs[0]->id);

        $this->control(['action' => 'next'])->assertJsonPath('current_song_id', $this->songs[1]->id);

        $this->control(['action' => 'next'])->assertJsonPath('current_song_id', null)->assertJsonPath(
            'is_playing',
            false,
        );
    }

    #[Test]
    public function previousRestartsASongPlayedForMoreThanFiveSeconds(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[1]->id, isPlaying: true, positionMs: 6_000);

        $this->control(['action' => 'previous'])->assertJsonPath(
            'current_song_id',
            $this->songs[1]->id,
        )->assertJsonPath('position_ms', 0);
    }

    #[Test]
    public function previousGoesBackEarlyInASong(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[1]->id, isPlaying: true, positionMs: 1_000);

        $this->control(['action' => 'previous'])->assertJsonPath('current_song_id', $this->songs[0]->id);
    }

    #[Test]
    public function severalReportsOfTheSameEndingMoveOnOnce(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true);

        $this->control(['action' => 'ended', 'song_id' => $this->songs[0]->id])->assertJsonPath(
            'current_song_id',
            $this->songs[1]->id,
        );

        $this->control(['action' => 'ended', 'song_id' => $this->songs[0]->id])->assertJsonPath(
            'current_song_id',
            $this->songs[1]->id,
        );

        Event::assertDispatchedTimes(JamPlaybackSynced::class, 1);
    }

    #[Test]
    public function guestsCannotControlPlaybackByDefault(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true);

        $this->control(['action' => 'pause'], $this->createGuest())->assertForbidden();
    }

    #[Test]
    public function guestsControlPlaybackInCollaborativeMode(): void
    {
        $this->session->update(['allow_guest_control' => true]);
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true);

        $this->control(['action' => 'pause'], $this->createGuest())->assertJsonPath('is_playing', false);
    }

    #[Test]
    public function guestsReportTheEndOfASong(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id, isPlaying: true);

        $this->control(['action' => 'ended', 'song_id' => $this->songs[0]->id], $this->createGuest())->assertJsonPath(
            'current_song_id',
            $this->songs[1]->id,
        );
    }

    #[Test]
    public function outsidersCannotEvenReportAnEnding(): void
    {
        $this->control(['action' => 'ended', 'song_id' => $this->songs[0]->id], create_user())->assertForbidden();
    }

    private function control(array $payload, ?User $user = null)
    {
        return $this->postAs("api/jam/{$this->session->uuid}/playback", $payload, $user ?? $this->session->host);
    }

    private function createGuest(): User
    {
        $guest = create_user();
        $this->session->participants()->attach($guest);

        return $guest;
    }

    /** @return array<string> */
    private function songIds(): array
    {
        return $this->songs->modelKeys();
    }

    /** @param array<string> $songIds */
    private function seedState(
        array $songIds,
        ?string $currentSongId = null,
        bool $isPlaying = false,
        int $positionMs = 0,
    ): void {
        app(JamStateStore::class)->putState(
            $this->session,
            JamState::make(
                JamPlaybackState::make($currentSongId, $isPlaying, $positionMs, now()->getTimestampMs()),
                JamQueue::make($songIds),
            ),
        );
    }

    private function state(): JamState
    {
        return app(JamStateStore::class)->getState($this->session);
    }
}
