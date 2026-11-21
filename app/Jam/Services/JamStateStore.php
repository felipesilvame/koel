<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\JamSession;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use Closure;
use Illuminate\Contracts\Cache\Lock;
use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Contracts\Cache\Repository as Cache;
use LogicException;

/**
 * The live state of each Jam, kept in the cache (Redis in production) rather than the database.
 */
class JamStateStore
{
    private const int LOCK_SECONDS = 3;
    private const int LOCK_WAIT_SECONDS = 3;

    public function __construct(
        private readonly Cache $cache,
    ) {}

    public function getState(JamSession $session): JamState
    {
        return JamState::make(
            playback: JamPlaybackState::fromArray($this->cache->get(self::playbackKey($session), [])),
            queue: JamQueue::fromArray($this->cache->get(self::queueKey($session), [])),
        );
    }

    public function putState(JamSession $session, JamState $state): void
    {
        $this->cache->forever(self::playbackKey($session), $state->playback->toArray());
        $this->cache->forever(self::queueKey($session), $state->queue->toArray());
    }

    public function forget(JamSession $session): void
    {
        $this->cache->forget(self::playbackKey($session));
        $this->cache->forget(self::queueKey($session));
    }

    /**
     * Run a read-modify-write of a session's state while no one else can change it.
     *
     * @template T
     * @param Closure(): T $callback
     * @return T
     */
    public function withLock(JamSession $session, Closure $callback): mixed
    {
        return $this->lock($session)->block(self::LOCK_WAIT_SECONDS, $callback);
    }

    private function lock(JamSession $session): Lock
    {
        $store = $this->cache->getStore();

        throw_unless($store instanceof LockProvider, LogicException::class, 'Jam needs a cache store with locks.');

        return $store->lock("jam:$session->uuid", self::LOCK_SECONDS);
    }

    private static function playbackKey(JamSession $session): string
    {
        return "jam:session:$session->uuid:state";
    }

    private static function queueKey(JamSession $session): string
    {
        return "jam:session:$session->uuid:queue";
    }
}
