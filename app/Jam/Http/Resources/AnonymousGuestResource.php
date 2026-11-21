<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Models\AnonymousGuest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnonymousGuestResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'id',
        'name',
        'avatar',
        'session_id',
    ];

    public function __construct(
        private readonly AnonymousGuest $guest,
    ) {
        parent::__construct($guest);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'jam-anonymous-guests',
            'id' => $this->guest->public_id,
            'name' => $this->guest->name,
            'avatar' => $this->guest->avatar,
            'session_id' => $this->guest->session->uuid,
        ];
    }
}
