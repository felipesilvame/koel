<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Enums\NativelyPlayableLosslessFormat;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Models\RadioStation;
use App\Models\Song;
use Illuminate\Support\Facades\URL;

/**
 * Signs the audio URLs anonymous guests stream from, like Koel's `AudioUrlSigner` does for users.
 */
class JamStreamUrlSigner
{
    private const int EXTRA_VALID_SECONDS = 30 * 60;

    /** @param list<NativelyPlayableLosslessFormat> $clientLosslessFormats */
    public function signSongStreamUrl(
        JamSession $session,
        Song $song,
        AnonymousGuest $guest,
        bool $transcode,
        array $clientLosslessFormats = [],
    ): string {
        $parameters = ['session' => $session->uuid, 'song' => $song->id, 'guest' => $guest->public_id];

        if ($transcode) {
            $parameters['transcode'] = 1;
        } elseif ($clientLosslessFormats) {
            $parameters['lossless'] = array_map(
                static fn (NativelyPlayableLosslessFormat $format): string => $format->value,
                $clientLosslessFormats,
            );
        }

        return static_url(self::signRoute('jam.stream.song', $parameters, (int) ceil($song->length)));
    }

    public function signRadioStreamUrl(JamSession $session, RadioStation $station, AnonymousGuest $guest): string
    {
        return static_url(self::signRoute('jam.stream.radio', [
            'session' => $session->uuid,
            'radioStation' => $station->id,
            'guest' => $guest->public_id,
        ]));
    }

    /** @param array<string, mixed> $parameters */
    private static function signRoute(string $name, array $parameters, int $playbackSeconds = 0): string
    {
        return URL::temporarySignedRoute(
            $name,
            now()->addSeconds($playbackSeconds + self::EXTRA_VALID_SECONDS),
            $parameters,
            absolute: false,
        );
    }
}
