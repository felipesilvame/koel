<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Models\RadioStation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A station as an anonymous guest sees it: in the same shape as Koel's own, but without anyone's favorites
 * and with nothing to edit.
 */
class JamRadioStationResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'name',
        'id',
        'url',
        'homepage_url',
        'logo',
        'description',
        'is_public',
        'created_at',
        'favorite',
        'permissions' => [
            'edit',
            'delete',
        ],
    ];

    public function __construct(
        private readonly RadioStation $station,
    ) {
        parent::__construct($station);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'radio-stations',
            'name' => $this->station->name,
            'id' => $this->station->id,
            'url' => $this->station->url,
            'homepage_url' => $this->station->homepage_url,
            'logo' => image_storage_url($this->station->logo),
            'description' => $this->station->description,
            'is_public' => $this->station->is_public,
            'created_at' => $this->station->created_at,
            'favorite' => false,
            'permissions' => [
                'edit' => false,
                'delete' => false,
            ],
        ];
    }
}
