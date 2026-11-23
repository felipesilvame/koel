<?php

declare(strict_types=1);

namespace App\Jam\Observers;

use App\Jam\Services\StaticJamService;
use App\Models\User;

/**
 * Closes a user's rooms before the database cascade would drop them with their images and state left behind.
 */
class StaticJamOwnerObserver
{
    public function __construct(
        private readonly StaticJamService $staticJamService,
    ) {}

    public function deleting(User $user): void
    {
        $this->staticJamService->deleteStaticJamsOwnedBy($user);
        $this->staticJamService->returnRoomsHostedBy($user);
    }
}
