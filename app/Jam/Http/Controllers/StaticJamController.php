<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\StaticJamStoreRequest;
use App\Jam\Http\Requests\StaticJamUpdateRequest;
use App\Jam\Http\Resources\StaticJamQuotaResource;
use App\Jam\Http\Resources\StaticJamResource;
use App\Jam\Models\StaticJam;
use App\Jam\Repositories\StaticJamRepository;
use App\Jam\Services\JamStateStore;
use App\Jam\Services\StaticJamQuotaService;
use App\Jam\Services\StaticJamService;
use App\Models\User;
use App\Repositories\UserRepository;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Response;

/**
 * Static Jams, for the users who own them and for admins, who can change anyone's.
 */
class StaticJamController extends Controller
{
    /** @param User $user */
    public function __construct(
        private readonly StaticJamService $staticJamService,
        private readonly Authenticatable $user,
    ) {}

    public function index(StaticJamRepository $repository, StaticJamQuotaService $quotaService)
    {
        return response()->json([
            'quota' => StaticJamQuotaResource::make($quotaService->getQuota($this->user)),
            'static_jams' => StaticJamResource::collection($repository->getAllOwnedBy($this->user)),
        ]);
    }

    public function store(StaticJamStoreRequest $request, UserRepository $userRepository)
    {
        $owner = $request->owner_id ? $userRepository->getOneByPublicId($request->owner_id) : $this->user;

        $this->authorize('createForOwner', [StaticJam::class, $owner]);

        $staticJam = $this->staticJamService->createStaticJam($this->user, $owner, $request->toDto());

        return StaticJamResource::make($staticJam)->response()->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(StaticJam $staticJam, JamStateStore $stateStore)
    {
        $this->authorize('view', $staticJam);

        return StaticJamResource::make($staticJam)->withPlayback($stateStore->getState($staticJam->session)->playback);
    }

    public function update(StaticJam $staticJam, StaticJamUpdateRequest $request)
    {
        $this->authorize('update', $staticJam);

        return StaticJamResource::make($this->staticJamService->updateStaticJam($staticJam, $request->toDto()));
    }

    public function destroy(StaticJam $staticJam)
    {
        $this->authorize('delete', $staticJam);

        $this->staticJamService->deleteStaticJam($staticJam);

        return response()->noContent();
    }
}
