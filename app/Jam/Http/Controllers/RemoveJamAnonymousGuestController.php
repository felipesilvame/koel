<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\AnonymousGuestService;

class RemoveJamAnonymousGuestController extends Controller
{
    public function __invoke(JamSession $session, AnonymousGuest $anonymousGuest, AnonymousGuestService $guestService)
    {
        $this->authorize('manage', $session);

        $guestService->remove($anonymousGuest);

        return response()->noContent();
    }
}
