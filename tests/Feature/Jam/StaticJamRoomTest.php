<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamPlaybackSynced;
use App\Jam\Events\JamQueueUpdated;
use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Jam\Services\JamSessionService;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Jam\Values\StaticJamSettings;
use App\Models\Song;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class StaticJamRoomTest extends TestCase
{
    private StaticJam $staticJam;
    private JamSession $session;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([
            JamPlaybackSynced::class,
            JamQueueUpdated::class,
            JamSessionClosed::class,
            JamSessionUpdated::class,
        ]);

        $this->freezeTime();

        $this->staticJam = StaticJam::factory()->createOne(['code' => 'lobby']);
        $this->session = $this->staticJam->session;
    }

    #[Test]
    public function anyoneJoinsWithThePermanentCodeWhileTheOwnerIsAway(): void
    {
        $this
            ->postAs('api/jam/join', ['code' => 'LOBBY'])
            ->assertOk()
            ->assertJsonPath('id', $this->session->uuid)
            ->assertJsonPath('host_id', $this->staticJam->owner->public_id)
            ->assertJsonPath('static_jam.owner_id', $this->staticJam->owner->public_id)
            ->assertJsonPath('static_jam.description', $this->staticJam->description)
            ->assertJsonCount(1, 'participants');
    }

    #[Test]
    public function theRoomStaysOpenWhenItsOwnerLeaves(): void
    {
        $this->enter($this->staticJam->owner);
        $this->enter(create_user());

        $this->postAs("api/jam/{$this->session->uuid}/leave", [], $this->staticJam->owner)->assertNoContent();

        self::assertTrue($this->session->refresh()->is_active);
        self::assertSame(1, $this->session->countListeners());
        Event::assertNotDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function theOwnerTakesHostingBackOnReturning(): void
    {
        $standIn = create_user();
        $this->enter($standIn);
        $this->session->update(['host_id' => $standIn->id]);

        $this
            ->postAs('api/jam/join', ['code' => 'lobby'], $this->staticJam->owner)
            ->assertOk()
            ->assertJsonPath('host_id', $this->staticJam->owner->public_id);
    }

    #[Test]
    public function hostingGoesBackToTheOwnerWhenAStandInLeaves(): void
    {
        $standIn = create_user();
        $this->enter($standIn);
        $this->session->update(['host_id' => $standIn->id]);

        $this->postAs("api/jam/{$this->session->uuid}/leave", [], $standIn)->assertNoContent();

        self::assertTrue($this->session->refresh()->isHostedBy($this->staticJam->owner));
        self::assertTrue($this->session->is_active);
    }

    #[Test]
    public function aStandInCannotEndOrReconfigureTheRoom(): void
    {
        $standIn = create_user();
        $this->enter($standIn);
        $this->session->update(['host_id' => $standIn->id]);

        $this->deleteAs("api/jam/{$this->session->uuid}", [], $standIn)->assertForbidden();
        $this->patchAs("api/jam/{$this->session->uuid}", ['name' => 'Mine now'], $standIn)->assertForbidden();
    }

    #[Test]
    public function startingAnotherJamOnlyTakesTheOwnerOutOfTheRoom(): void
    {
        $this->enter($this->staticJam->owner);

        $this->postAs('api/jam', [], $this->staticJam->owner)->assertCreated();

        self::assertTrue($this->session->refresh()->is_active);
        self::assertSame(0, $this->session->countListeners());
    }

    #[Test]
    public function anEmptyRoomStandsByAndResumesForTheNextListener(): void
    {
        $this->enter($this->staticJam->owner);
        $song = Song::factory()->createOne();
        $this->startPlaying([$song]);
        $this->travel(30)->seconds();

        $this->leave($this->staticJam->owner);

        self::assertFalse($this->playback()->isPlaying);
        self::assertSame(30_000, $this->playback()->positionMs);

        $this->travel(1)->hours();
        $this->enter(create_user());

        self::assertTrue($this->playback()->isPlaying);
        self::assertSame(30_000, $this->playback()->positionAt(now()->getTimestampMs()));
    }

    #[Test]
    public function anonymousGuestsKeepTheRoomGoingAndWakeItUp(): void
    {
        $this->enter($this->staticJam->owner);
        $this->startPlaying([Song::factory()->createOne()]);

        $guestId = $this
            ->postJson('api/jam/guests', ['code' => 'lobby', 'name' => 'Ana'])
            ->assertCreated()
            ->json('guest.id');

        $this->leave($this->staticJam->owner);

        self::assertTrue($this->playback()->isPlaying);

        $this->leave($this->findGuest($guestId));

        self::assertFalse($this->playback()->isPlaying);

        $this->postJson('api/jam/guests', ['code' => 'lobby', 'name' => 'Bea'])->assertCreated();

        self::assertTrue($this->playback()->isPlaying);
    }

    #[Test]
    public function aRoomStandsByWhenKeepingAnonymousGuestsOutEmptiesIt(): void
    {
        $this->postJson('api/jam/guests', ['code' => 'lobby', 'name' => 'Ana'])->assertCreated();
        $this->startPlaying([Song::factory()->createOne()]);

        $this->staticJam->update(['settings' => StaticJamSettings::make(allowAnonymousGuests: false)]);
        $this->sessionService()->bringInLineWith($this->staticJam->refresh());

        self::assertSame(0, $this->session->countListeners());
        self::assertTrue($this->playback()->isOnStandby);
    }

    #[Test]
    public function aRoomPausedByHandStaysPausedForTheNextListener(): void
    {
        $this->enter($this->staticJam->owner);
        $this->startPlaying([Song::factory()->createOne()], isPlaying: false);
        $this->leave($this->staticJam->owner);

        $this->enter(create_user());

        self::assertFalse($this->playback()->isPlaying);
    }

    #[Test]
    public function aRoomThatPlaysOnWhileEmptyHasMovedOnForTheNextListener(): void
    {
        $this->staticJam->update(['settings' => StaticJamSettings::make(autoPauseWhenEmpty: false)]);
        $this->enter($this->staticJam->owner);
        $songs = Song::factory()->createMany([['length' => 60], ['length' => 60], ['length' => 60]]);
        $this->startPlaying($songs);

        $this->leave($this->staticJam->owner);
        $this->travel(130)->seconds();

        $this->enter(create_user());

        self::assertSame($songs[2]->id, $this->playback()->currentSongId);
        self::assertSame(10_000, $this->playback()->positionAt(now()->getTimestampMs()));
        self::assertTrue($this->playback()->isPlaying);
    }

    #[Test]
    public function aSongAddedToASilentRoomWithNoHostStartsByItself(): void
    {
        $guest = create_user();
        $this->enter($guest);
        $song = Song::factory()->createOne();

        $this
            ->putAs("api/jam/{$this->session->uuid}/queue", ['song_ids' => [$song->id]], $guest)
            ->assertOk()
            ->assertJsonPath('playback.current_song_id', $song->id)
            ->assertJsonPath('playback.is_playing', true);
    }

    #[Test]
    public function aSongAddedWhileTheHostIsThereWaitsForThem(): void
    {
        $this->enter($this->staticJam->owner);

        $this
            ->putAs(
                "api/jam/{$this->session->uuid}/queue",
                [
                    'song_ids' => [Song::factory()->createOne()->id],
                ],
                $this->staticJam->owner,
            )
            ->assertOk()
            ->assertJsonPath('playback.is_playing', false);
    }

    private function enter(User $user): void
    {
        $this->sessionService()->joinSession($this->session, $user);
    }

    private function leave(User|AnonymousGuest $listener): void
    {
        $this->sessionService()->leaveSession($this->session->refresh(), $listener);
    }

    private function findGuest(string $publicId): AnonymousGuest
    {
        /** @var AnonymousGuest */
        return $this->session->anonymousGuests()->where('public_id', $publicId)->sole();
    }

    /** @param iterable<Song> $songs */
    private function startPlaying(iterable $songs, bool $isPlaying = true): void
    {
        $songIds = collect($songs)->pluck('id')->all();

        app(JamStateStore::class)->putState(
            $this->session,
            JamState::make(
                playback: JamPlaybackState::make(
                    currentSongId: $songIds[0],
                    isPlaying: $isPlaying,
                    updatedAtServerMs: now()->getTimestampMs(),
                ),
                queue: JamQueue::make($songIds),
            ),
        );
    }

    private function playback(): JamPlaybackState
    {
        return app(JamStateStore::class)->getState($this->session)->playback;
    }

    private function sessionService(): JamSessionService
    {
        return app(JamSessionService::class);
    }
}
