<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Helpers\Uuid;
use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamSessionSettings;
use App\Jam\Values\JamSnapshot;
use App\Jam\Values\JamState;
use App\Models\User;
use App\Repositories\SongRepository;
use Illuminate\Validation\ValidationException;

class JamSessionService
{
    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly JamStateStore $stateStore,
        private readonly SongRepository $songRepository,
        private readonly AnonymousGuestService $anonymousGuestService,
        private readonly StaticJamRoomKeeper $roomKeeper,
        private readonly JamCodeGenerator $codeGenerator,
        private readonly JamDeviceRegistry $deviceRegistry,
    ) {}

    public function createSession(User $host, JamSessionSettings $settings): JamSession
    {
        $this->leaveCurrentSession($host);

        /** @var JamSession $session */
        $session = JamSession::query()->create([
            'uuid' => Uuid::generate(),
            'code' => $this->codeGenerator->generateUnusedCode(),
            'host_id' => $host->id,
            'name' => $settings->name ?? __('jam.default_name', ['host' => $host->name]),
            'allow_guest_queue' => $settings->allowGuestQueue ?? true,
            'allow_guest_control' => $settings->allowGuestControl ?? false,
            'allow_anonymous_guests' => $settings->allowAnonymousGuests ?? true,
        ]);

        $session->participants()->attach($host);

        $this->stateStore->putState(
            $session,
            JamState::make(playback: JamPlaybackState::make(updatedAtServerMs: now()->getTimestampMs())),
        );

        return $session;
    }

    public function joinSession(JamSession $session, User $user): JamSession
    {
        if ($session->hasParticipant($user)) {
            return $session;
        }

        $this->leaveCurrentSession($user);
        $session->participants()->attach($user);
        $this->roomKeeper->welcome($session, $user);
        $this->announceChanges($session);

        return $session;
    }

    /**
     * A host who leaves either hands the session over to `$newHost` or ends it for everyone. A static Jam's
     * room never ends that way: it goes back to its owner, whether they are in it or not.
     */
    public function leaveSession(JamSession $session, User|AnonymousGuest $listener, ?User $newHost = null): void
    {
        if ($listener instanceof AnonymousGuest) {
            $this->anonymousGuestService->remove($listener);

            return;
        }

        $user = $listener;

        if (!$session->isHostedBy($user)) {
            $this->removeFromSession($session, $user);

            return;
        }

        if (!$newHost && !$session->isStatic()) {
            $this->closeSession($session);

            return;
        }

        $session->update([
            'host_id' => $newHost ? self::assertCanTakeOver($session, $newHost)->id : $session->staticJam->user_id,
        ]);

        $this->removeFromSession($session, $user);
    }

    private static function assertCanTakeOver(JamSession $session, User $newHost): User
    {
        throw_if(
            $session->isHostedBy($newHost) || !$session->hasParticipant($newHost),
            ValidationException::withMessages(['new_host_id' => __('jam.new_host_must_participate')]),
        );

        return $newHost;
    }

    public function removeParticipant(JamSession $session, User $participant): void
    {
        throw_if(
            $session->isHostedBy($participant),
            ValidationException::withMessages(['participant' => __('jam.host_can_only_leave')]),
        );

        $this->removeFromSession($session, $participant);
    }

    public function updateSettings(JamSession $session, JamSessionSettings $settings): JamSession
    {
        $this->applyChanges($session, $settings->toAttributes());

        return $session;
    }

    /**
     * A static Jam is where its room's settings are kept, so a change to it is carried over to the room.
     */
    public function bringInLineWith(StaticJam $staticJam): void
    {
        $session = $staticJam->session;

        $this->applyChanges($session, $staticJam->toSessionAttributes());

        if (!$session->is_active) {
            $this->closeSession($session);
        }
    }

    /**
     * Turning off anonymous guests also sends away the ones listening.
     *
     * @param array<string, mixed> $attributes
     */
    private function applyChanges(JamSession $session, array $attributes): void
    {
        $session->update($attributes);

        if (!$session->allow_anonymous_guests) {
            $this->anonymousGuestService->removeAllFrom($session);
            $this->roomKeeper->standByIfEmpty($session);
        }

        $this->announceChanges($session);
    }

    public function closeSession(JamSession $session): void
    {
        $session->update(['is_active' => false]);
        $session->participants()->detach();
        $this->anonymousGuestService->removeAllFrom($session);
        $this->stateStore->forget($session);

        event(new JamSessionClosed($session));
    }

    /**
     * An anonymous guest sees the queue as the host does, since the host is who brought them in.
     */
    public function getSnapshot(JamSession $session, User|AnonymousGuest $listener): JamSnapshot
    {
        $state = $this->stateStore->getState($session);
        $songViewer = $listener instanceof User ? $listener : $session->host;

        return JamSnapshot::make(
            session: $session,
            playbackState: $state->playback,
            queue: $state->queue,
            songs: $this->songRepository->getMany($state->queue->songIds, preserveOrder: true, scopedUser: $songViewer),
            songViewer: $songViewer,
        );
    }

    private function leaveCurrentSession(User $user): void
    {
        $currentSession = $this->repository->findActiveForUser($user);

        if ($currentSession) {
            $this->leaveSession($currentSession, $user);
        }
    }

    private function removeFromSession(JamSession $session, User $user): void
    {
        $session->participants()->detach($user);
        $this->deviceRegistry->forgetUser($session, $user);
        $this->roomKeeper->standByIfEmpty($session);
        $this->announceChanges($session);
    }

    private function announceChanges(JamSession $session): void
    {
        event(new JamSessionUpdated($session->refresh()));
    }
}
