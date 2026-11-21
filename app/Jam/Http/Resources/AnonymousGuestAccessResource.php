<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Values\AnonymousGuestAccess;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnonymousGuestAccessResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'token',
        'guest' => AnonymousGuestResource::JSON_STRUCTURE,
        'session' => JamSessionResource::JSON_STRUCTURE,
    ];

    public function __construct(
        private readonly AnonymousGuestAccess $access,
    ) {
        parent::__construct($access);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'token' => $this->access->plainTextToken,
            'guest' => AnonymousGuestResource::make($this->access->guest),
            'session' => JamSessionResource::make($this->access->guest->session),
        ];
    }
}
