<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Enums\JamRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Only what other participants should see: no email or account details.
 */
class JamParticipantResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'id',
        'name',
        'avatar',
        'role',
    ];

    public function __construct(
        private readonly User $user,
        private readonly JamRole $role,
    ) {
        parent::__construct($user);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->user->public_id,
            'name' => $this->user->name,
            'avatar' => $this->user->avatar,
            'role' => $this->role->value,
        ];
    }
}
