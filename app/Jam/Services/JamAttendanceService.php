<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Repositories\AnonymousGuestRepository;
use App\Jam\Repositories\JamSessionRepository;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

/**
 * Notices listeners who are gone without having said so, as when a phone drops the page. Anonymous guests are
 * dropped from any Jam soon after they fall silent. Accounts are only dropped from a static Jam, much later: an
 * ordinary Jam is cleared of them when it ends, but a static Jam's room never does. Both are tidied whenever
 * someone comes by.
 */
class JamAttendanceService
{
    private const int SEEN_PRECISION_SECONDS = 60;

    public function __construct(
        private readonly JamSessionRepository $sessionRepository,
        private readonly AnonymousGuestRepository $guestRepository,
        private readonly JamSessionService $sessionService,
        private readonly StaticJamRoomKeeper $roomKeeper,
        private readonly JamDeviceRegistry $deviceRegistry,
    ) {}

    /**
     * An account in the Jam on several devices stays in it while one of them is left.
     *
     * @param ?string $deviceId The device leaving, unknown to older pages
     */
    public function leaveFromDevice(
        JamSession $session,
        User|AnonymousGuest $listener,
        ?string $deviceId,
        ?User $newHost = null,
    ): void {
        $staysOnAnotherDevice =
            $listener instanceof User
            && $deviceId !== null
            && $this->deviceRegistry->releaseDevice($session, $listener, $deviceId);

        if (!$staysOnAnotherDevice) {
            $this->sessionService->leaveSession($session, $listener, $newHost);
        }
    }

    public function noteSeen(JamSession $session, User|AnonymousGuest $listener): void
    {
        if (self::markSeen($session, $listener)) {
            $this->dropSilentListeners($session);
        }
    }

    /**
     * With no one else there, playback is held where it was when the last of them was still listening.
     *
     * @return Collection<int, User|AnonymousGuest> The listeners dropped
     */
    public function dropSilentListeners(JamSession $session): Collection
    {
        $silentListeners = $this->getSilentListeners($session);

        if ($silentListeners->isNotEmpty() && $silentListeners->count() === $session->countListeners()) {
            $this->roomKeeper->standBy($session, $silentListeners->max(self::lastSeenAt(...)));
        }

        return $silentListeners->each(
            fn (User|AnonymousGuest $listener) => $this->sessionService->leaveSession($session, $listener),
        );
    }

    /**
     * @return bool Whether it was time to note it again
     */
    private static function markSeen(JamSession $session, User|AnonymousGuest $listener): bool
    {
        $notedBefore = now()->subSeconds(self::SEEN_PRECISION_SECONDS);

        if ($listener instanceof AnonymousGuest) {
            return $listener->updated_at->lt($notedBefore) && $listener->touch();
        }

        return $session->participants()->wherePivot('updated_at', '<', $notedBefore)->updateExistingPivot($listener, [])
        > 0;
    }

    /** @return Collection<int, User|AnonymousGuest> */
    private function getSilentListeners(JamSession $session): Collection
    {
        $silentParticipants = $session->isStatic()
            ? $this->sessionRepository
                ->getParticipantsLastSeenBefore($session, now()->subMinutes(JamSession::LISTENER_TIMEOUT_MINUTES))
                ->toBase()
            : collect();

        return $silentParticipants->concat($this->guestRepository->getLastSeenBefore(
            $session,
            now()->subMinutes(JamSession::ANONYMOUS_GUEST_TIMEOUT_MINUTES),
        ));
    }

    private static function lastSeenAt(User|AnonymousGuest $listener): CarbonInterface
    {
        return $listener instanceof User ? $listener->getRelation('pivot')->updated_at : $listener->updated_at;
    }
}
