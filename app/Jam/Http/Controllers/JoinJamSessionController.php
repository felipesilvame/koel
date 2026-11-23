<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JoinJamSessionRequest;
use App\Jam\Http\Resources\JamSessionResource;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Services\JamAttendanceService;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Response;

class JoinJamSessionController extends Controller
{
    /** @param User $user */
    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly JamSessionService $sessionService,
        private readonly JamAttendanceService $attendanceService,
        private readonly Authenticatable $user,
    ) {}

    public function __invoke(JoinJamSessionRequest $request)
    {
        $session = $this->repository->findActiveByCode($request->code);

        abort_unless((bool) $session, Response::HTTP_NOT_FOUND, __('jam.code_not_found'));

        $this->authorize('join', $session);

        $this->attendanceService->dropSilentListeners($session);

        return JamSessionResource::make($this->sessionService->joinSession($session, $this->user));
    }
}
