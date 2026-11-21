<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\JamPlaybackRequest;
use App\Jam\Http\Resources\JamPlaybackStateResource;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamPlaybackService;

class ControlJamPlaybackController extends Controller
{
    public function __invoke(JamSession $session, JamPlaybackRequest $request, JamPlaybackService $playbackService)
    {
        $command = $request->toCommand();

        $this->authorize($command->action->requiresControl() ? 'control' : 'view', $session);

        return JamPlaybackStateResource::make($playbackService->applyCommand($session, $command)->playback);
    }
}
