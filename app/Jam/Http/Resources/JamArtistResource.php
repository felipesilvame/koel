<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Models\Artist;
use App\Services\Integrations\MusicBrainzService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An artist as an anonymous guest sees it: in the same shape as Koel's own, without anyone's favorites,
 * rating or permissions.
 */
class JamArtistResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'id',
        'name',
        'image',
        'album_cover',
        'description',
        'created_at',
        'is_external',
        'favorite',
        'rating',
        'permissions' => [
            'edit',
        ],
    ];

    public function __construct(
        private readonly Artist $artist,
    ) {
        parent::__construct($artist);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'artists',
            'id' => $this->artist->id,
            'name' => $this->artist->name,
            'image' => image_storage_url($this->artist->image),
            'album_cover' => image_storage_url($this->artist->album_cover),
            'description' => $this->artist->description,
            'created_at' => $this->artist->created_at,
            'mbid' => $this->when(MusicBrainzService::enabled(), $this->artist->mbid),
            'is_external' => false,
            'favorite' => false,
            'rating' => 0,
            'permissions' => [
                'edit' => false,
            ],
        ];
    }
}
