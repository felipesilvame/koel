<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JamSyncRequest;
use App\Jam\Http\Resources\JamSyncResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamAttendanceService;
use App\Jam\Services\JamDeviceRegistry;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

class FetchJamSyncController extends Controller
{
    /** @param User|AnonymousGuest $listener */
    public function __construct(
        private readonly JamSessionService $sessionService,
        private readonly JamAttendanceService $attendanceService,
        private readonly JamDeviceRegistry $deviceRegistry,
        private readonly Authenticatable $listener,
    ) {}

    public function __invoke(JamSession $session, JamSyncRequest $request)
    {
        $this->authorize('view', $session);

        $this->attendanceService->noteSeen($session, $this->listener);

        return JamSyncResource::make(
            $this->sessionService->getSnapshot($session, $this->listener),
            $this->listensOnly($session, $request->device),
        );
    }

    /**
     * Of the devices an account follows the Jam on, only the first controls it.
     */
    private function listensOnly(JamSession $session, ?string $deviceId): bool
    {
        if (!$this->listener instanceof User || $deviceId === null) {
            return false;
        }

        $this->deviceRegistry->noteSeen($session, $this->listener, $deviceId);

        return !$this->deviceRegistry->isLeadDevice($session, $this->listener, $deviceId);
    }
}
