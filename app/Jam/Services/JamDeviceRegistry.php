<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\JamSession;
use App\Models\User;
use Illuminate\Contracts\Cache\Repository as Cache;

/**
 * The devices each account follows a Jam on, as a computer and a phone signed in to the same account. They
 * share one membership, so the first device to arrive leads and the others only listen, and leaving from one
 * of them keeps the account in the Jam while another is still there. A device that stops syncing is gone.
 */
class JamDeviceRegistry
{
    private const int DEVICE_TIMEOUT_SECONDS = 120;

    public function __construct(
        private readonly Cache $cache,
    ) {}

    public function noteSeen(JamSession $session, User $user, string $deviceId): void
    {
        $lastSeenByDevice = $this->getLiveDevices($session, $user);
        $lastSeenByDevice[$deviceId] = now()->getTimestamp();

        $this->cache->put(self::key($session, $user), $lastSeenByDevice, self::DEVICE_TIMEOUT_SECONDS);
    }

    public function isLeadDevice(JamSession $session, User $user, string $deviceId): bool
    {
        return array_key_first($this->getLiveDevices($session, $user)) === $deviceId;
    }

    /**
     * @return bool Whether the account is still in the Jam on another device
     */
    public function releaseDevice(JamSession $session, User $user, string $deviceId): bool
    {
        $lastSeenByDevice = $this->getLiveDevices($session, $user);
        unset($lastSeenByDevice[$deviceId]);

        $this->cache->put(self::key($session, $user), $lastSeenByDevice, self::DEVICE_TIMEOUT_SECONDS);

        return (bool) $lastSeenByDevice;
    }

    public function forgetUser(JamSession $session, User $user): void
    {
        $this->cache->forget(self::key($session, $user));
    }

    /** @return array<string, int> When each device was last seen, in the order they arrived */
    private function getLiveDevices(JamSession $session, User $user): array
    {
        $seenSince = now()->subSeconds(self::DEVICE_TIMEOUT_SECONDS)->getTimestamp();

        return array_filter(
            $this->cache->get(self::key($session, $user), []),
            static fn (int $lastSeenAt): bool => $lastSeenAt >= $seenSince,
        );
    }

    private static function key(JamSession $session, User $user): string
    {
        return "jam:session:$session->uuid:devices:$user->id";
    }
}
