<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\StaticJamQuotaUpdateRequest;
use App\Jam\Http\Resources\StaticJamQuotaResource;
use App\Jam\Models\StaticJam;
use App\Jam\Services\StaticJamQuotaService;
use App\Models\User;

/**
 * Whether a user can have static Jams, and how many. Only admins see and decide that.
 */
class StaticJamQuotaController extends Controller
{
    public function __construct(
        private readonly StaticJamQuotaService $quotaService,
    ) {}

    public function show(User $user)
    {
        $this->authorize('manageQuota', [StaticJam::class, $user]);

        return StaticJamQuotaResource::make($this->quotaService->getQuota($user));
    }

    public function update(User $user, StaticJamQuotaUpdateRequest $request)
    {
        $this->authorize('manageQuota', [StaticJam::class, $user]);

        return StaticJamQuotaResource::make($this->quotaService->updateQuota($user, $request->changes()));
    }
}
