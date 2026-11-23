<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Enums\JamPlaybackAction;
use App\Jam\Events\JamPlaybackSynced;
use App\Jam\Events\JamQueueUpdated;
use App\Jam\Models\JamSession;
use App\Jam\Values\JamPlaybackCommand;
use App\Jam\Values\JamState;
use App\Jam\Values\UnattendedJam;
use Carbon\CarbonInterface;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;

/**
 * The shared player of a Jam: what plays, where it is, and what comes next.
 */
class JamPlaybackService
{
    public function __construct(
        private readonly JamStateStore $stateStore,
    ) {}

    public function applyCommand(JamSession $session, JamPlaybackCommand $command): JamState
    {
        return $this->transition($session, static fn (JamState $state, int $now): JamState => match ($command->action) {
            JamPlaybackAction::PLAY => $state->play((string) $command->songId, $command->positionMs ?? 0, $now),
            JamPlaybackAction::PAUSE => $state->pause($command->positionMs, $now),
            JamPlaybackAction::RESUME => $state->resume($command->positionMs, $now),
            JamPlaybackAction::SEEK => $state->seek($command->positionMs ?? 0, $now),
            JamPlaybackAction::NEXT => $state->next($now),
            JamPlaybackAction::PREVIOUS => $state->previous($now),
            JamPlaybackAction::ENDED => $state->end((string) $command->songId, $now),
        });
    }

    /**
     * @param array<string> $songIds
     * @param bool $onlyAdditionsAllowed Whether the change may only add songs, keeping the queued ones in order
     * @param ?string $playSongId A song from `$songIds` to start playing right away
     */
    public function replaceQueue(
        JamSession $session,
        array $songIds,
        bool $onlyAdditionsAllowed,
        ?string $playSongId = null,
    ): JamState {
        $startsByItself = $session->isUnattended();

        return $this->transition($session, static function (JamState $state, int $now) use (
            $songIds,
            $onlyAdditionsAllowed,
            $playSongId,
            $startsByItself,
        ): JamState {
            $previousQueue = $state->queue;
            $newQueue = $previousQueue->replaceWith($songIds);

            throw_if(
                $onlyAdditionsAllowed && !$previousQueue->isOnlyExtendedBy($newQueue),
                AuthorizationException::class,
                __('jam.only_additions_allowed'),
            );

            $state = $state->replaceQueue($newQueue, $now);

            if ($playSongId) {
                return $state->play($playSongId, 0, $now);
            }

            return $startsByItself ? UnattendedJam::make($state)->playFirstAdditionTo($previousQueue, $now) : $state;
        });
    }

    public function standBy(JamSession $session, CarbonInterface $since): JamState
    {
        return $this->transition($session, static fn (JamState $state): JamState => UnattendedJam::make(
            $state,
        )->standBy((int) $since->getTimestampMs()));
    }

    /** @param array<string, int> $durationsMs Of the queued songs, by id */
    public function pickUp(JamSession $session, array $durationsMs): JamState
    {
        return $this->transition($session, static fn (JamState $state, int $now): JamState => UnattendedJam::make(
            $state,
        )->pickUp($durationsMs, $now));
    }

    /**
     * @param Closure(JamState, int): JamState $change Takes the state and the server time in ms
     */
    private function transition(JamSession $session, Closure $change): JamState
    {
        [$before, $after] = $this->stateStore->withLock($session, function () use ($session, $change): array {
            $before = $this->stateStore->getState($session);
            $after = $change($before, now()->getTimestampMs());

            $this->stateStore->putState($session, $after);

            return [$before, $after];
        });

        if ($after->queue->version !== $before->queue->version) {
            event(new JamQueueUpdated($session, $after->queue));
        }

        if ($after->playback->version !== $before->playback->version) {
            event(new JamPlaybackSynced($session, $after->playback));
        }

        return $after;
    }
}
