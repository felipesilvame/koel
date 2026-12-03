<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Values\JamSnapshot;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Everything a player needs to catch up with a Jam: when it joins, reconnects, or comes back to the tab.
 */
class JamSyncResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'session' => JamSessionResource::JSON_STRUCTURE,
        'playback' => JamPlaybackStateResource::JSON_STRUCTURE,
        'queue' => JamQueueResource::JSON_STRUCTURE,
        'server_time_ms',
    ];

    /**
     * @param ?bool $listensOnly Whether the device asking only listens, as when the same account leads from
     *  another; only a sync asks
     */
    public function __construct(
        private readonly JamSnapshot $snapshot,
        private readonly ?bool $listensOnly = null,
    ) {
        parent::__construct($snapshot);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'session' => JamSessionResource::make($this->snapshot->session),
            'playback' => JamPlaybackStateResource::make($this->snapshot->playbackState),
            'queue' => JamQueueResource::make(
                $this->snapshot->queue,
                $this->snapshot->songs,
                $this->snapshot->songViewer,
            ),
            'server_time_ms' => now()->getTimestampMs(),
            'listens_only' => $this->when($this->listensOnly !== null, $this->listensOnly),
        ];
    }
}
