<?php

declare(strict_types=1);

namespace App\Jam\Policies;

use App\Jam\Models\JamSession;
use App\Models\User;

class JamSessionPolicy
{
    public function view(User $user, JamSession $session): bool
    {
        return $session->is_active && $session->hasParticipant($user);
    }

    public function join(User $user, JamSession $session): bool
    {
        return $session->is_active && $session->host->organization_id === $user->organization_id;
    }

    public function control(User $user, JamSession $session): bool
    {
        if (!$this->view($user, $session)) {
            return false;
        }

        return $session->isHostedBy($user) || $session->allow_guest_control;
    }

    public function addToQueue(User $user, JamSession $session): bool
    {
        return $this->control($user, $session) || $this->view($user, $session) && $session->allow_guest_queue;
    }

    public function manage(User $user, JamSession $session): bool
    {
        return $session->is_active && $session->isHostedBy($user);
    }
}
