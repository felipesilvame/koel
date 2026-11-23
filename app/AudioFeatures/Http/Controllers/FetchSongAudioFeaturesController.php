<?php

declare(strict_types=1);

namespace App\AudioFeatures\Http\Controllers;

use App\AudioFeatures\Http\Resources\SongAudioFeaturesResource;
use App\Http\Controllers\Controller;
use App\Models\Song;

class FetchSongAudioFeaturesController extends Controller
{
    public function __invoke(Song $song)
    {
        $this->authorize('access', $song);

        return SongAudioFeaturesResource::make($song);
    }
}
