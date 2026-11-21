<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Values\JamPlaybackState;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JamPlaybackStateResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'current_song_id',
        'is_playing',
        'position_ms',
        'updated_at_server_ms',
        'version',
        'server_time_ms',
    ];

    public function __construct(
        private readonly JamPlaybackState $state,
    ) {
        parent::__construct($state);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            ...$this->state->toArray(),
            'server_time_ms' => now()->getTimestampMs(),
        ];
    }
}
