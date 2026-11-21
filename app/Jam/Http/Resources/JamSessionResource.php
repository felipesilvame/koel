<?php

declare(strict_types=1);

namespace App\Jam\Http\Resources;

use App\Jam\Models\JamSession;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The same for every participant, so it can be broadcast; each player works out its own permissions
 * from `host_id` and the two `allow_guest_*` settings.
 */
class JamSessionResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'id',
        'code',
        'name',
        'host_id',
        'allow_guest_queue',
        'allow_guest_control',
        'participants' => [
            '*' => JamParticipantResource::JSON_STRUCTURE,
        ],
        'created_at',
    ];

    public function __construct(
        private readonly JamSession $session,
    ) {
        parent::__construct($session);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'jam-sessions',
            'id' => $this->session->uuid,
            'code' => $this->session->code,
            'name' => $this->session->name,
            'host_id' => $this->session->host->public_id,
            'allow_guest_queue' => $this->session->allow_guest_queue,
            'allow_guest_control' => $this->session->allow_guest_control,
            'participants' => $this->session->participants->map(fn (User $participant): JamParticipantResource => JamParticipantResource::make(
                $participant,
                $this->session->roleOf($participant),
            )),
            'created_at' => $this->session->created_at,
        ];
    }
}
