<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamSessionService;
use App\Models\User;

class RemoveJamParticipantController extends Controller
{
    public function __invoke(JamSession $session, User $participant, JamSessionService $sessionService)
    {
        $this->authorize('manage', $session);

        $sessionService->removeParticipant($session, $participant);

        return response()->noContent();
    }
}
