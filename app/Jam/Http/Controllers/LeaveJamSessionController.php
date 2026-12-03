<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\LeaveJamSessionRequest;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamAttendanceService;
use App\Models\User;
use App\Repositories\UserRepository;
use Illuminate\Contracts\Auth\Authenticatable;

class LeaveJamSessionController extends Controller
{
    /** @param User|AnonymousGuest $listener */
    public function __construct(
        private readonly JamAttendanceService $attendanceService,
        private readonly UserRepository $userRepository,
        private readonly Authenticatable $listener,
    ) {}

    public function __invoke(JamSession $session, LeaveJamSessionRequest $request)
    {
        $this->authorize('view', $session);

        $newHost = $request->new_host_id ? $this->userRepository->getOneByPublicId($request->new_host_id) : null;

        $this->attendanceService->leaveFromDevice($session, $this->listener, $request->device, $newHost);

        return response()->noContent();
    }
}
