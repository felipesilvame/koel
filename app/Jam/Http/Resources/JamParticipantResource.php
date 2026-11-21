<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Enums\JamRole;
use App\Jam\Models\AnonymousGuest;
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
        private readonly User|AnonymousGuest $participant,
        private readonly JamRole $role,
    ) {
        parent::__construct($participant);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->participant->public_id,
            'name' => $this->participant->name,
            'avatar' => $this->participant->avatar,
            'role' => $this->role->value,
        ];
    }
}
