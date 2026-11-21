<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Models\Album;
use App\Services\Integrations\MusicBrainzService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An album as an anonymous guest sees it: in the same shape as Koel's own, without anyone's favorites,
 * rating or permissions.
 */
class JamAlbumResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'id',
        'name',
        'artist_id',
        'artist_name',
        'cover',
        'small_cover',
        'created_at',
        'year',
        'description',
        'is_external',
        'favorite',
        'length',
        'rating',
        'permissions' => [
            'edit',
        ],
    ];

    public function __construct(
        private readonly Album $album,
    ) {
        parent::__construct($album);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'albums',
            'id' => $this->album->id,
            'name' => $this->album->name,
            'artist_id' => $this->album->artist->id,
            'artist_name' => $this->album->artist->name,
            'cover' => image_storage_url($this->album->cover),
            'small_cover' => image_storage_url($this->album->small_cover ?: $this->album->cover),
            'created_at' => $this->album->created_at,
            'mbid' => $this->when(MusicBrainzService::enabled(), $this->album->mbid),
            'year' => $this->album->year,
            'description' => $this->album->description,
            'is_external' => false,
            'favorite' => false,
            'length' => (float) ($this->album->length ?? 0),
            'rating' => 0,
            'permissions' => [
                'edit' => false,
            ],
        ];
    }
}
