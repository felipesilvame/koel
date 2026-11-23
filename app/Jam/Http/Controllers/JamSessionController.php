<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JamSessionSettingsRequest;
use App\Jam\Http\Resources\JamSessionResource;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Response;

class JamSessionController extends Controller
{
    /** @param User $user */
    public function __construct(
        private readonly JamSessionService $sessionService,
        private readonly Authenticatable $user,
    ) {}

    public function store(JamSessionSettingsRequest $request)
    {
        $session = $this->sessionService->createSession($this->user, $request->toSettings());

        return JamSessionResource::make($session)->response()->setStatusCode(Response::HTTP_CREATED);
    }

    public function update(JamSession $session, JamSessionSettingsRequest $request)
    {
        $this->authorize('configure', $session);

        return JamSessionResource::make($this->sessionService->updateSettings($session, $request->toSettings()));
    }

    public function destroy(JamSession $session)
    {
        $this->authorize('close', $session);

        $this->sessionService->closeSession($session);

        return response()->noContent();
    }
}
