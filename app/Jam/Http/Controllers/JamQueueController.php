<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JamQueueUpdateRequest;
use App\Jam\Http\Resources\JamQueueResource;
use App\Jam\Http\Resources\JamSyncResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamPlaybackService;
use App\Jam\Services\JamSessionService;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;

class JamQueueController extends Controller
{
    /**
     * Anonymous guests can read the queue, but only signed-in users reach `update`.
     *
     * @param User|AnonymousGuest $listener
     */
    public function __construct(
        private readonly JamSessionService $sessionService,
        private readonly JamPlaybackService $playbackService,
        private readonly Authenticatable $listener,
    ) {}

    public function show(JamSession $session)
    {
        $this->authorize('view', $session);

        $snapshot = $this->sessionService->getSnapshot($session, $this->listener);

        return JamQueueResource::make($snapshot->queue, $snapshot->songs, $snapshot->songViewer);
    }

    public function update(JamSession $session, JamQueueUpdateRequest $request)
    {
        $this->authorize('addToQueue', $session);

        if ($request->play_song_id) {
            $this->authorize('control', $session);
        }

        $this->playbackService->replaceQueue(
            session: $session,
            songIds: $request->song_ids,
            onlyAdditionsAllowed: $this->listener->cannot('control', $session),
            playSongId: $request->play_song_id,
        );

        return JamSyncResource::make($this->sessionService->getSnapshot($session, $this->listener));
    }
}
