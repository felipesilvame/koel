<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamPlaybackSynced;
use App\Jam\Events\JamQueueUpdated;
use App\Jam\Http\Resources\JamQueueResource;
use App\Jam\Http\Resources\JamSyncResource;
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

class JamQueueTest extends TestCase
{
    private JamSession $session;

    /** @var Collection<int, Song> */
    private Collection $songs;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamPlaybackSynced::class, JamQueueUpdated::class]);

        $this->session = JamSession::factory()->createOne();
        $this->songs = Song::factory()->createMany(3);
    }

    #[Test]
    public function hostReplacesTheQueue(): void
    {
        $songIds = [$this->songs[2]->id, $this->songs[0]->id];

        $this
            ->replaceQueue(['song_ids' => $songIds])
            ->assertOk()
            ->assertJsonStructure(JamSyncResource::JSON_STRUCTURE)
            ->assertJsonPath('queue.songs.0.id', $this->songs[2]->id)
            ->assertJsonPath('queue.version', 1);

        self::assertSame($songIds, $this->state()->queue->songIds);
        Event::assertDispatched(JamQueueUpdated::class);
        Event::assertNotDispatched(JamPlaybackSynced::class);
    }

    #[Test]
    public function removingTheCurrentSongMovesOnToTheNextRemainingOne(): void
    {
        [$first, $second, $third] = $this->songs;
        $this->seedState([$first->id, $second->id, $third->id], currentSongId: $second->id);

        $this->replaceQueue(['song_ids' => [$first->id, $third->id]])->assertJsonPath(
            'playback.current_song_id',
            $third->id,
        )->assertJsonPath('playback.is_playing', true);
    }

    #[Test]
    public function removingTheCurrentSongAndAllAfterItStopsPlayback(): void
    {
        [$first, $second] = $this->songs;
        $this->seedState([$first->id, $second->id], currentSongId: $second->id);

        $this->replaceQueue(['song_ids' => [$first->id]])->assertJsonPath(
            'playback.current_song_id',
            null,
        )->assertJsonPath('playback.is_playing', false);
    }

    #[Test]
    public function replaceTheQueueAndPlayASongFromIt(): void
    {
        $this->replaceQueue(['song_ids' => $this->songIds(), 'play_song_id' => $this->songs[1]->id])->assertJsonPath(
            'playback.current_song_id',
            $this->songs[1]->id,
        )->assertJsonPath('playback.is_playing', true);
    }

    #[Test]
    public function theSongToPlayMustBeInTheNewQueue(): void
    {
        $this->replaceQueue([
            'song_ids' => [$this->songs[0]->id],
            'play_song_id' => $this->songs[1]->id,
        ])->assertJsonValidationErrors('play_song_id');
    }

    #[Test]
    public function rejectsSongsThatDoNotExist(): void
    {
        $this->replaceQueue(['song_ids' => ['not-a-song']])->assertJsonValidationErrors('song_ids');
    }

    #[Test]
    public function guestsMayOnlyAddSongs(): void
    {
        [$first, $second] = $this->songs;
        $this->seedState([$first->id]);
        $guest = $this->createGuest();

        $this->replaceQueue(['song_ids' => [$first->id, $second->id]], $guest)->assertOk();
        $this->replaceQueue(['song_ids' => [$second->id]], $guest)->assertForbidden();

        self::assertSame([$first->id, $second->id], $this->state()->queue->songIds);
    }

    #[Test]
    public function guestsCannotTouchTheQueueWhenTheHostSaysSo(): void
    {
        $this->session->update(['allow_guest_queue' => false]);

        $this->replaceQueue(['song_ids' => $this->songIds()], $this->createGuest())->assertForbidden();
    }

    #[Test]
    public function guestsCannotStartASongThroughTheQueue(): void
    {
        $this->replaceQueue([
            'song_ids' => $this->songIds(),
            'play_song_id' => $this->songs[0]->id,
        ], $this->createGuest())->assertForbidden();
    }

    #[Test]
    public function showListsTheQueuedSongsInOrder(): void
    {
        $this->seedState([$this->songs[2]->id, $this->songs[0]->id]);

        $this
            ->getAs("api/jam/{$this->session->uuid}/queue", $this->session->host)
            ->assertOk()
            ->assertJsonStructure(JamQueueResource::JSON_STRUCTURE)
            ->assertJsonPath('songs.0.id', $this->songs[2]->id)
            ->assertJsonPath('songs.1.id', $this->songs[0]->id);
    }

    #[Test]
    public function syncReturnsEverythingAPlayerNeeds(): void
    {
        $this->seedState($this->songIds(), currentSongId: $this->songs[0]->id);

        $this
            ->getAs("api/jam/{$this->session->uuid}/sync", $this->session->host)
            ->assertOk()
            ->assertJsonStructure(JamSyncResource::JSON_STRUCTURE)
            ->assertJsonPath('session.id', $this->session->uuid)
            ->assertJsonPath('playback.current_song_id', $this->songs[0]->id)
            ->assertJsonCount(3, 'queue.songs');
    }

    private function replaceQueue(array $payload, ?User $user = null)
    {
        return $this->putAs("api/jam/{$this->session->uuid}/queue", $payload, $user ?? $this->session->host);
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
    private function seedState(array $songIds, ?string $currentSongId = null): void
    {
        app(JamStateStore::class)->putState(
            $this->session,
            JamState::make(
                JamPlaybackState::make($currentSongId, isPlaying: $currentSongId !== null),
                JamQueue::make($songIds),
            ),
        );
    }

    private function state(): JamState
    {
        return app(JamStateStore::class)->getState($this->session);
    }
}
