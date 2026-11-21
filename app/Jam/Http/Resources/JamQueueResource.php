<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Http\Resources\SongResource;
use App\Jam\Values\JamQueue;
use App\Models\Song;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

class JamQueueResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'version',
        'songs',
    ];

    /** @param Collection<array-key, Song> $songs */
    public function __construct(
        private readonly JamQueue $queue,
        private readonly Collection $songs,
        private readonly User $songViewer,
    ) {
        parent::__construct($queue);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'version' => $this->queue->version,
            'songs' => SongResource::collection($this->songs)->for($this->songViewer),
        ];
    }
}
