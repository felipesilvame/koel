<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Jam\Values\JamPlaybackState;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StaticJamResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'id',
        'code',
        'name',
        'description',
        'theme',
        'logo',
        'og_image',
        'is_active',
        'settings' => [
            'allow_guest_queue',
            'allow_guest_control',
            'allow_anonymous_guests',
            'auto_pause_when_empty',
        ],
        'owner' => [
            'id',
            'name',
            'avatar',
        ],
        'session_id',
        'listeners_count',
        'created_at',
    ];

    private ?JamPlaybackState $playback = null;

    public function __construct(
        private readonly StaticJam $staticJam,
    ) {
        parent::__construct($staticJam);
    }

    /**
     * Include what the room plays right now.
     */
    public function withPlayback(JamPlaybackState $playback): self
    {
        $this->playback = $playback;

        return $this;
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'static-jams',
            'id' => $this->staticJam->id,
            'code' => $this->staticJam->code,
            'name' => $this->staticJam->name,
            'description' => $this->staticJam->description,
            'theme' => $this->staticJam->theme,
            'logo' => image_storage_url($this->staticJam->logo),
            'og_image' => image_storage_url($this->staticJam->og_image),
            'is_active' => $this->staticJam->is_active,
            'settings' => $this->staticJam->settings->toArray(),
            'owner' => [
                'id' => $this->staticJam->owner->public_id,
                'name' => $this->staticJam->owner->name,
                'avatar' => $this->staticJam->owner->avatar,
            ],
            'session_id' => $this->staticJam->session->uuid,
            'listeners_count' => $this->countListeners(),
            'playback' => $this->when(
                (bool) $this->playback,
                fn (): JamPlaybackStateResource => JamPlaybackStateResource::make($this->playback),
            ),
            'created_at' => $this->staticJam->created_at,
        ];
    }

    /**
     * Leaves out the ones that are long gone, whom the room is only rid of once someone comes by.
     */
    private function countListeners(): int
    {
        $session = $this->staticJam->session;
        $participantsSeenSince = now()->subMinutes(JamSession::LISTENER_TIMEOUT_MINUTES);
        $guestsSeenSince = now()->subMinutes(JamSession::ANONYMOUS_GUEST_TIMEOUT_MINUTES);

        return (
            $session->participants->where('pivot.updated_at', '>=', $participantsSeenSince)->count()
            + $session->anonymousGuests->where('updated_at', '>=', $guestsSeenSince)->count()
        );
    }
}
