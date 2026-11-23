<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\StaticJamResource;
use App\Jam\Models\StaticJam;
use App\Jam\Repositories\StaticJamRepository;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

class FetchAllStaticJamsController extends Controller
{
    /** @param User $user */
    public function __construct(
        private readonly StaticJamRepository $repository,
        private readonly Authenticatable $user,
    ) {}

    public function __invoke()
    {
        $this->authorize('administer', StaticJam::class);

        return StaticJamResource::collection($this->repository->getAllInOrganization($this->user->organization));
    }
}
