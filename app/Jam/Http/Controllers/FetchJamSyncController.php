<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\JamSyncResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamAttendanceService;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

class FetchJamSyncController extends Controller
{
    /** @param User|AnonymousGuest $listener */
    public function __construct(
        private readonly JamSessionService $sessionService,
        private readonly JamAttendanceService $attendanceService,
        private readonly Authenticatable $listener,
    ) {}

    public function __invoke(JamSession $session)
    {
        $this->authorize('view', $session);

        $this->attendanceService->noteSeen($session, $this->listener);

        return JamSyncResource::make($this->sessionService->getSnapshot($session, $this->listener));
    }
}
