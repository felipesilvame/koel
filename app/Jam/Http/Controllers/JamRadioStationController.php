<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\JamRadioStationResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStreamUrlSigner;
use App\Models\RadioStation;
use App\Repositories\RadioStationRepository;
use App\Services\Radio\RadioStreamMetadata;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Anonymous guests can tune in to the public stations of the host's library while they listen on their own.
 */
class JamRadioStationController extends Controller
{
    /** @param AnonymousGuest $guest */
    public function __construct(
        private readonly Authenticatable $guest,
    ) {}

    public function index(JamSession $session, RadioStationRepository $repository)
    {
        $this->authorize('view', $session);

        $stations = $repository->getAllForUser($session->host)->where('is_public', true)->values();

        return JamRadioStationResource::collection($stations);
    }

    public function streamUrl(JamSession $session, RadioStation $radioStation, JamStreamUrlSigner $signer)
    {
        $this->authorize('listenToRadio', [$session, $radioStation]);

        return response()->json(['url' => $signer->signRadioStreamUrl($session, $radioStation, $this->guest)]);
    }

    public function nowPlaying(JamSession $session, RadioStation $radioStation)
    {
        $this->authorize('listenToRadio', [$session, $radioStation]);

        return response()->json(RadioStreamMetadata::getCached($radioStation));
    }
}
