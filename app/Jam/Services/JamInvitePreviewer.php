<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\JamSession;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Values\JamInvitePreview;
use App\Models\Song;
use App\Repositories\SongRepository;

class JamInvitePreviewer
{
    public function __construct(
        private readonly JamSessionRepository $sessionRepository,
        private readonly JamStateStore $stateStore,
        private readonly SongRepository $songRepository,
    ) {}

    public function preview(string $code): JamInvitePreview
    {
        $code = strtoupper($code);
        $session = $this->sessionRepository->findActiveByCode($code);
        $headline = $session ? self::headlineFor($session) : 'Join a Jam!';
        $coverFileName = $session ? $this->findPlayingSong($session)?->album?->cover : null;

        return JamInvitePreview::make(
            code: $code,
            headline: $headline,
            hostName: $session?->host->name,
            coverFileName: $coverFileName ?: null,
            title: sprintf('%s Listen together live and in sync on %s', $headline, koel_branding('name')),
            description: self::describe($session, $code),
            imageUrl: route('jam.preview-image', [
                'code' => $code,
                'v' => substr(md5($headline . $coverFileName), 0, 8),
            ]),
            imageAlt: sprintf('%s Join with code %s', $headline, $code),
            pageUrl: route('jam.join', ['code' => $code]),
            joinUrl: client_url("jam/join/$code"),
        );
    }

    private function findPlayingSong(JamSession $session): ?Song
    {
        $state = $this->stateStore->getState($session);
        $songId = $state->playback->currentSongId ?? $state->queue->first();

        return $songId ? $this->songRepository->getMany([$songId], scopedUser: $session->host)->first() : null;
    }

    private static function headlineFor(JamSession $session): string
    {
        $endsWithJam = str($session->name)->lower()->trim()->endsWith('jam');

        return sprintf($endsWithJam ? 'Join %s!' : 'Join %s Jam!', $session->name);
    }

    private static function describe(?JamSession $session, string $code): string
    {
        if (!$session) {
            return sprintf(
                'Join a jam live with the code: %s. Listen to the same music at the same time, perfectly in sync with everyone in the jam.',
                $code,
            );
        }

        $invitation = sprintf("Join %s's jam live with the current code: %s.", $session->host->name, $code);

        return $session->allow_anonymous_guests
            ? "$invitation Listen to the same music, perfectly in sync with everyone. No account needed."
            : "$invitation Listen to the same music at the same time, perfectly in sync with everyone in the jam.";
    }
}
