<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Values\StaticJamQuota;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StaticJamQuotaResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'can_create_static_jams',
        'max_static_jams',
        'used',
    ];

    public function __construct(
        private readonly StaticJamQuota $quota,
    ) {
        parent::__construct($quota);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'can_create_static_jams' => $this->quota->canCreate,
            'max_static_jams' => $this->quota->max,
            'used' => $this->quota->used,
        ];
    }
}
