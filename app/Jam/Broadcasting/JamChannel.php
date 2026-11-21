<?php

declare(strict_types=1);

namespace App\Jam\Broadcasting;

use App\Jam\Repositories\JamSessionRepository;
use App\Models\User;

/**
 * The presence channel of a Jam, open to its participants. What `join()` returns is how the other
 * participants see the user in the channel's member list.
 */
class JamChannel
{
    public function __construct(
        private readonly JamSessionRepository $repository,
    ) {}

    /** @return array{id: string, name: string, avatar: string}|false */
    public function join(User $user, string $uuid): array|false
    {
        $session = $this->repository->findOneBy(['uuid' => $uuid]);

        if (!$session || $user->cannot('view', $session)) {
            return false;
        }

        return [
            'id' => $user->public_id,
            'name' => $user->name,
            'avatar' => $user->avatar,
        ];
    }
}
