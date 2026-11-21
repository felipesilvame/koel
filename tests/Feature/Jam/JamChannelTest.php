<?php

namespace Tests\Feature\Jam;

use App\Jam\Models\JamSession;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class JamChannelTest extends TestCase
{
    private JamSession $session;

    public function setUp(): void
    {
        parent::setUp();

        config([
            'broadcasting.default' => 'pusher',
            'broadcasting.connections.pusher.key' => 'pusher-key',
            'broadcasting.connections.pusher.secret' => 'pusher-secret',
            'broadcasting.connections.pusher.app_id' => 'pusher-app-id',
            'broadcasting.connections.pusher.options.cluster' => 'eu',
        ]);

        self::registerChannelsOnTheNowDefaultConnection();

        $this->session = JamSession::factory()->createOne();
    }

    private static function registerChannelsOnTheNowDefaultConnection(): void
    {
        require base_path('routes/jam-channels.php');
    }

    #[Test]
    public function participantsJoinThePresenceChannel(): void
    {
        $host = $this->session->host;

        $response = $this->postAs('api/broadcasting/auth', $this->channelAuthPayload(), $host)->assertOk();

        self::assertSame(
            ['id' => $host->public_id, 'name' => $host->name, 'avatar' => $host->avatar],
            json_decode($response->json('channel_data'), true)['user_info'],
        );
    }

    #[Test]
    public function outsidersCannotJoinThePresenceChannel(): void
    {
        $this->postAs('api/broadcasting/auth', $this->channelAuthPayload(), create_user())->assertForbidden();
    }

    #[Test]
    public function nobodyJoinsTheChannelOfAClosedSession(): void
    {
        $this->session->update(['is_active' => false]);

        $this->postAs('api/broadcasting/auth', $this->channelAuthPayload(), $this->session->host)->assertForbidden();
    }

    /** @return array{channel_name: string, socket_id: string} */
    private function channelAuthPayload(): array
    {
        return [
            'channel_name' => "presence-jam.{$this->session->uuid}",
            'socket_id' => '1234.5678',
        ];
    }
}
