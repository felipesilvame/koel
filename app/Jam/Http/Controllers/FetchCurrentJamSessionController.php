<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\JamSessionResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Services\JamAttendanceService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Someone who comes back to a static Jam long after they were last heard of is no longer in it.
 */
class FetchCurrentJamSessionController extends Controller
{
    /** @param User|AnonymousGuest $listener */
    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly JamAttendanceService $attendanceService,
        private readonly Authenticatable $listener,
    ) {}

    public function __invoke()
    {
        $session = $this->repository->findActiveForListener($this->listener);

        if (
            !$session
            || $this->attendanceService->dropSilentListeners($session)->contains($this->isCurrentListener(...))
        ) {
            return response()->noContent();
        }

        return JamSessionResource::make($session);
    }

    private function isCurrentListener(User|AnonymousGuest $listener): bool
    {
        return $listener->is($this->listener);
    }
}
