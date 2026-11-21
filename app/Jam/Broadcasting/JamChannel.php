<?php

declare(strict_types=1);

namespace App\Jam\Broadcasting;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Repositories\JamSessionRepository;
use App\Models\User;

/**
 * The presence channel of a Jam, open to its participants, anonymous guests included. What `join()`
 * returns is how the other participants see the listener in the channel's member list.
 */
class JamChannel
{
    public function __construct(
        private readonly JamSessionRepository $repository,
    ) {}

    /** @return array{id: string, name: string, avatar: string}|false */
    public function join(User|AnonymousGuest $listener, string $uuid): array|false
    {
        $session = $this->repository->findOneBy(['uuid' => $uuid]);

        if (!$session || $listener->cannot('view', $session)) {
            return false;
        }

        return [
            'id' => $listener->public_id,
            'name' => $listener->name,
            'avatar' => $listener->avatar,
        ];
    }
}
