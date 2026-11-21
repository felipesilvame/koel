<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Helpers\Uuid;
use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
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
    /** Letters and digits that can't be mistaken for one another when read aloud or typed. */
    private const string CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    private const int CODE_LENGTH = 6;

    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly JamStateStore $stateStore,
        private readonly SongRepository $songRepository,
        private readonly AnonymousGuestService $anonymousGuestService,
    ) {}

    public function createSession(User $host, JamSessionSettings $settings): JamSession
    {
        $this->leaveCurrentSession($host);

        /** @var JamSession $session */
        $session = JamSession::query()->create([
            'uuid' => Uuid::generate(),
            'code' => $this->generateUnusedCode(),
            'host_id' => $host->id,
            'name' => $settings->name ?? sprintf("%s's Jam", $host->name),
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
        $this->announceChanges($session);

        return $session;
    }

    /**
     * A host who leaves either hands the session over to `$newHost` or ends it for everyone.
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

        if (!$newHost) {
            $this->closeSession($session);

            return;
        }

        throw_if($newHost->is($user) || !$session->hasParticipant($newHost), ValidationException::withMessages([
            'new_host_id' => 'The new host must be another participant.',
        ]));

        $session->update(['host_id' => $newHost->id]);
        $this->removeFromSession($session, $user);
    }

    public function removeParticipant(JamSession $session, User $participant): void
    {
        throw_if(
            $session->isHostedBy($participant),
            ValidationException::withMessages(['participant' => 'The host can only leave the session.']),
        );

        $this->removeFromSession($session, $participant);
    }

    /**
     * Turning off anonymous guests also sends away the ones listening.
     */
    public function updateSettings(JamSession $session, JamSessionSettings $settings): JamSession
    {
        $session->update($settings->toAttributes());

        if (!$session->allow_anonymous_guests) {
            $this->anonymousGuestService->removeAllFrom($session);
        }

        $this->announceChanges($session);

        return $session;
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
        $this->announceChanges($session);
    }

    private function announceChanges(JamSession $session): void
    {
        event(new JamSessionUpdated($session->refresh()));
    }

    private function generateUnusedCode(): string
    {
        do {
            $code = self::generateCode();
        } while ($this->repository->isCodeTaken($code));

        return $code;
    }

    private static function generateCode(): string
    {
        $lastIndex = strlen(self::CODE_ALPHABET) - 1;

        return implode('', array_map(
            static fn (): string => self::CODE_ALPHABET[random_int(0, $lastIndex)],
            range(1, self::CODE_LENGTH),
        ));
    }
}
