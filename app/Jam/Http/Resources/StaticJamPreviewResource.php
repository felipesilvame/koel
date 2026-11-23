<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Models\StaticJam;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * What anyone with a room's link sees before joining it.
 */
class StaticJamPreviewResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'code',
        'name',
        'description',
        'logo',
        'allow_anonymous_guests',
    ];

    public function __construct(
        private readonly StaticJam $staticJam,
    ) {
        parent::__construct($staticJam);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'code' => $this->staticJam->code,
            'name' => $this->staticJam->name,
            'description' => $this->staticJam->description,
            'logo' => image_storage_url($this->staticJam->logo),
            'allow_anonymous_guests' => $this->staticJam->settings->allowAnonymousGuests,
        ];
    }
}
