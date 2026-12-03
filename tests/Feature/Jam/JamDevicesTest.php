<?php

namespace Tests\Feature\Jam;

use App\Helpers\Uuid;
use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class JamDevicesTest extends TestCase
{
    private JamSession $session;
    private string $computer;
    private string $phone;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamSessionUpdated::class, JamSessionClosed::class]);
        $this->freezeSecond();

        $this->session = JamSession::factory()->createOne();
        $this->computer = Uuid::generate();
        $this->phone = Uuid::generate();
    }

    #[Test]
    public function onlyTheFirstDeviceOfAnAccountLeads(): void
    {
        $this->syncFrom($this->computer)->assertJsonPath('listens_only', false);
        $this->syncFrom($this->phone)->assertJsonPath('listens_only', true);
        $this->syncFrom($this->computer)->assertJsonPath('listens_only', false);
    }

    #[Test]
    public function aSyncThatNamesNoDeviceLeads(): void
    {
        $this->syncFrom($this->computer);

        $this->getAs("api/jam/{$this->session->uuid}/sync", $this->session->host)->assertJsonPath(
            'listens_only',
            false,
        );
    }

    #[Test]
    public function leavingFromOneDeviceKeepsTheAccountInTheJam(): void
    {
        $this->syncFrom($this->computer);
        $this->syncFrom($this->phone);

        $this->leaveFrom($this->phone)->assertNoContent();

        self::assertTrue($this->session->refresh()->is_active);
        self::assertTrue($this->session->hasParticipant($this->session->host));
        Event::assertNotDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function theNextDeviceLeadsOnceTheFirstLeaves(): void
    {
        $this->syncFrom($this->computer);
        $this->syncFrom($this->phone);

        $this->leaveFrom($this->computer);

        $this->syncFrom($this->phone)->assertJsonPath('listens_only', false);
    }

    #[Test]
    public function leavingFromTheLastDeviceLeaves(): void
    {
        $this->syncFrom($this->computer);

        $this->leaveFrom($this->computer)->assertNoContent();

        self::assertFalse($this->session->refresh()->is_active);
    }

    #[Test]
    public function aDeviceThatStoppedSyncingNoLongerCounts(): void
    {
        $this->syncFrom($this->computer);
        $this->travel(3)->minutes();

        $this->syncFrom($this->phone)->assertJsonPath('listens_only', false);
        $this->leaveFrom($this->phone);

        self::assertFalse($this->session->refresh()->is_active);
    }

    #[Test]
    public function aRemovedParticipantStartsAfreshOnRejoining(): void
    {
        $guest = create_user();
        $this->session->participants()->attach($guest);
        $this->syncFrom($this->computer, $guest);
        $this->syncFrom($this->phone, $guest);

        app(JamSessionService::class)->removeParticipant($this->session, $guest);
        $this->postAs('api/jam/join', ['code' => $this->session->code], $guest)->assertOk();

        $this->syncFrom($this->phone, $guest)->assertJsonPath('listens_only', false);
    }

    private function syncFrom(string $device, ?User $user = null): TestResponse
    {
        return $this->getAs(
            "api/jam/{$this->session->uuid}/sync?device=$device",
            $user ?? $this->session->host,
        )->assertOk();
    }

    private function leaveFrom(string $device): TestResponse
    {
        return $this->postAs("api/jam/{$this->session->uuid}/leave", ['device' => $device], $this->session->host);
    }
}
