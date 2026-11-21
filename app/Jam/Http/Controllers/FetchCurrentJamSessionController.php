<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\JamSessionResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Repositories\JamSessionRepository;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

class FetchCurrentJamSessionController extends Controller
{
    /** @param User|AnonymousGuest $listener */
    public function __construct(
        private readonly JamSessionRepository $repository,
        private readonly Authenticatable $listener,
    ) {}

    public function __invoke()
    {
        $session = $this->repository->findActiveForListener($this->listener);

        return $session ? JamSessionResource::make($session) : response()->noContent();
    }
}
