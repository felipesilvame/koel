<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Models\StaticJam;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * What a static Jam adds to the session that is its room: whose it is, and how it looks.
 */
class JamRoomResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'owner_id',
        'description',
        'theme',
        'logo',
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
            'owner_id' => $this->staticJam->owner->public_id,
            'description' => $this->staticJam->description,
            'theme' => $this->staticJam->theme,
            'logo' => image_storage_url($this->staticJam->logo),
        ];
    }
}
