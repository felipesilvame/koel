<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JoinJamAsAnonymousGuestRequest;
use App\Jam\Http\Resources\AnonymousGuestAccessResource;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Services\AnonymousGuestService;
use Illuminate\Http\Response;

class JoinJamAsAnonymousGuestController extends Controller
{
    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly AnonymousGuestService $guestService,
    ) {}

    public function __invoke(JoinJamAsAnonymousGuestRequest $request)
    {
        $session = $this->repository->findActiveByCode($request->code);

        abort_unless((bool) $session, Response::HTTP_NOT_FOUND, 'No Jam is running with this code.');

        $this->authorize('joinAnonymously', $session);

        return AnonymousGuestAccessResource::make($this->guestService->join($session, $request->name))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }
}
