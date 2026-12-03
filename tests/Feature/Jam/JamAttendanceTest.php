<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamPlaybackSynced;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Jam\Services\JamAttendanceService;
use App\Jam\Services\JamSessionService;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Song;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class JamAttendanceTest extends TestCase
{
    private StaticJam $staticJam;
    private JamSession $session;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamPlaybackSynced::class, JamSessionUpdated::class]);
        $this->freezeSecond();

        $this->staticJam = StaticJam::factory()->createOne();
        $this->session = $this->staticJam->session;
    }

    #[Test]
    public function listenersWhoKeepSyncingStay(): void
    {
        $listener = create_user();
        $this->enter($listener);

        $this->travel(25)->minutes();
        $this->getAs("api/jam/{$this->session->uuid}/sync", $listener)->assertOk();
        $this->travel(25)->minutes();
        $this->tidyUp();

        self::assertTrue($this->session->hasParticipant($listener));
    }

    #[Test]
    public function anonymousGuestsWhoKeepSyncingStay(): void
    {
        $guest = $this->createGuest();

        $this->travel(4)->minutes();

        $this
            ->withToken($guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY])->plainTextToken)
            ->getJson("api/jam/{$this->session->uuid}/sync")
            ->assertOk();

        $this->travel(4)->minutes();
        $this->tidyUp();

        self::assertModelExists($guest);
    }

    #[Test]
    public function silentListenersAreGoneByTheTimeSomeoneJoins(): void
    {
        $silentUser = create_user();
        $this->enter($silentUser);
        $silentGuest = $this->createGuest();
        $silentGuest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY]);

        $this->travel(31)->minutes();

        $this
            ->postAs('api/jam/join', ['code' => $this->staticJam->code])
            ->assertOk()
            ->assertJsonCount(1, 'participants');

        self::assertFalse($this->session->hasParticipant($silentUser));
        self::assertModelMissing($silentGuest);
        self::assertFalse($silentGuest->tokens()->exists());
    }

    #[Test]
    public function silentAnonymousGuestsAreDroppedLongBeforeAccounts(): void
    {
        $user = create_user();
        $this->enter($user);
        $guest = $this->createGuest();

        $this->travel(6)->minutes();
        $this->tidyUp();

        self::assertModelMissing($guest);
        self::assertTrue($this->session->hasParticipant($user));
    }

    #[Test]
    public function silentListenersAreGoneByTheTimeAnAnonymousGuestJoins(): void
    {
        $this->enter(create_user());
        $this->travel(31)->minutes();

        $this
            ->postJson('api/jam/guests', ['code' => $this->staticJam->code, 'name' => 'Ana'])
            ->assertCreated()
            ->assertJsonCount(1, 'session.participants');
    }

    #[Test]
    public function silentListenersAreDroppedWhileOthersListen(): void
    {
        $silentUser = create_user();
        $this->enter($silentUser);
        $this->travel(29)->minutes();
        $listener = create_user();
        $this->enter($listener);
        $this->travel(2)->minutes();

        $this
            ->getAs("api/jam/{$this->session->uuid}/sync", $listener)
            ->assertOk()
            ->assertJsonCount(1, 'session.participants');

        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function someoneBackAfterALongTimeIsNoLongerInTheRoom(): void
    {
        $listener = create_user();
        $this->enter($listener);

        $this->travel(31)->minutes();

        $this->getAs('api/jam/current', $listener)->assertNoContent();
        self::assertFalse($this->session->hasParticipant($listener));
    }

    #[Test]
    public function someoneBackSoonIsStillInTheRoom(): void
    {
        $listener = create_user();
        $this->enter($listener);

        $this->travel(10)->minutes();

        $this->getAs('api/jam/current', $listener)->assertOk()->assertJsonPath('id', $this->session->uuid);
    }

    #[Test]
    public function theRoomResumesFromWhereTheLastSilentListenerWasSeen(): void
    {
        $this->enter(create_user());
        $this->startPlaying(Song::factory()->createOne());
        $this->travel(20)->seconds();
        $this->enter(create_user());
        $this->travel(1)->days();

        $this->postAs('api/jam/join', ['code' => $this->staticJam->code])->assertOk();

        self::assertTrue($this->playback()->isPlaying);
        self::assertSame(20_000, $this->playback()->positionAt(now()->getTimestampMs()));
    }

    #[Test]
    public function theRoomPlaysOnForThoseWhoAreStillThere(): void
    {
        $this->enter(create_user());
        $this->startPlaying(Song::factory()->createOne());
        $this->travel(31)->minutes();
        $this->enter(create_user());

        $this->tidyUp();

        self::assertTrue($this->playback()->isPlaying);
        self::assertSame(1, $this->session->countListeners());
    }

    #[Test]
    public function hostingGoesBackToTheOwnerWhenAStandInFallsSilent(): void
    {
        $standIn = create_user();
        $this->enter($standIn);
        $this->session->update(['host_id' => $standIn->id]);

        $this->travel(31)->minutes();
        $this->tidyUp();

        self::assertTrue($this->session->refresh()->isHostedBy($this->staticJam->owner));
    }

    #[Test]
    public function listenersLongGoneAreNotCounted(): void
    {
        $this->enter(create_user());
        $this->createGuest();
        $this->travel(31)->minutes();
        $this->createGuest();

        $this->getAs("api/jam/static/{$this->staticJam->code}", $this->staticJam->owner)->assertJsonPath(
            'listeners_count',
            1,
        );
    }

    #[Test]
    public function silentAnonymousGuestsLeaveOrdinaryJamsOnTheHostsNextSync(): void
    {
        $ordinarySession = JamSession::factory()->createOne();
        $guest = AnonymousGuest::factory()->for($ordinarySession, 'session')->createOne();

        $this->travel(6)->minutes();

        $this
            ->getAs("api/jam/{$ordinarySession->uuid}/sync", $ordinarySession->host)
            ->assertOk()
            ->assertJsonCount(1, 'session.participants');

        self::assertModelMissing($guest);
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function ordinaryJamsKeepTheirSilentAccounts(): void
    {
        $ordinarySession = JamSession::factory()->createOne();

        $this->travel(31)->minutes();

        self::assertCount(0, app(JamAttendanceService::class)->dropSilentListeners($ordinarySession));
        self::assertTrue($ordinarySession->hasParticipant($ordinarySession->host));
    }

    private function tidyUp(): void
    {
        app(JamAttendanceService::class)->dropSilentListeners($this->session->refresh());
    }

    private function enter(User $user): void
    {
        app(JamSessionService::class)->joinSession($this->session, $user);
    }

    private function createGuest(): AnonymousGuest
    {
        return AnonymousGuest::factory()->for($this->session, 'session')->createOne();
    }

    private function startPlaying(Song $song): void
    {
        app(JamStateStore::class)->putState(
            $this->session,
            JamState::make(
                playback: JamPlaybackState::make(
                    currentSongId: $song->id,
                    isPlaying: true,
                    updatedAtServerMs: now()->getTimestampMs(),
                ),
                queue: JamQueue::make([$song->id]),
            ),
        );
    }

    private function playback(): JamPlaybackState
    {
        return app(JamStateStore::class)->getState($this->session)->playback;
    }
}
