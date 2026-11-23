<?php

declare(strict_types=1);

namespace App\AudioFeatures\Http\Controllers;

use App\AudioFeatures\Http\Resources\SongAudioFeaturesResource;
use App\AudioFeatures\Models\SongAudioFeature;
use App\AudioFeatures\Services\AnalysisQueue;
use App\Http\Controllers\Controller;
use App\Models\Song;
use Illuminate\Http\Response;

class AnalyzeSongAudioFeaturesController extends Controller
{
    public function __invoke(Song $song, AnalysisQueue $queue)
    {
        $this->authorize('analyze', [SongAudioFeature::class, $song]);

        abort_unless(
            $queue->isAvailable(),
            Response::HTTP_SERVICE_UNAVAILABLE,
            __('audio_features.analyzer_unavailable'),
        );

        $queue->queueReanalysis($song);

        return SongAudioFeaturesResource::make($song)->response()->setStatusCode(Response::HTTP_ACCEPTED);
    }
}
