<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Models\JamSession;
use App\Models\RadioStation;
use App\Services\Radio\RadioStreamService;

class StreamJamRadioController extends Controller
{
    public function __invoke(JamSession $session, RadioStation $radioStation, RadioStreamService $radioStreamService)
    {
        $this->authorize('listenToRadio', [$session, $radioStation]);

        return $radioStreamService->stream($radioStation);
    }
}
