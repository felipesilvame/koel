<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\JamSession;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Values\JamInviteLink;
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

    /**
     * @param bool $isStaticLink Whether the link is a static Jam's, which tells apart the links of no known Jam
     */
    public function preview(string $code, bool $isStaticLink = false): JamInvitePreview
    {
        $session = $this->sessionRepository->findActiveByCode($code);
        $link = JamInviteLink::make($code, isStatic: $session ? $session->isStatic() : $isStaticLink);
        $headline = $session ? self::headlineFor($session) : 'Join a Jam!';
        $coverFileName = $session ? $this->findCover($session) : null;
        $bannerFileName = $session?->staticJam?->og_image;

        return JamInvitePreview::make(
            code: $link->code,
            headline: $headline,
            hostName: $session?->host->name,
            coverFileName: $coverFileName ?: null,
            bannerFileName: $bannerFileName,
            title: $session?->staticJam->name ?? sprintf(
                '%s Listen together live and in sync on %s',
                $headline,
                koel_branding('name'),
            ),
            description: $session?->staticJam?->description ?: self::describe($session, $link->code),
            imageUrl: $link->imageUrl(version: substr(md5($headline . $coverFileName . $bannerFileName), 0, 8)),
            imageAlt: sprintf('%s Join with code %s', $headline, $link->code),
            pageUrl: $link->pageUrl(),
            joinUrl: $link->joinUrl(),
        );
    }

    private function findCover(JamSession $session): ?string
    {
        return $session->staticJam?->logo ?: $this->findPlayingSong($session)?->album?->cover;
    }

    private function findPlayingSong(JamSession $session): ?Song
    {
        $state = $this->stateStore->getState($session);
        $songId = $state->playback->currentSongId ?? $state->queue->first();

        return $songId ? $this->songRepository->getMany([$songId], scopedUser: $session->host)->first() : null;
    }

    private static function headlineFor(JamSession $session): string
    {
        if ($session->isStatic()) {
            return sprintf('Join %s!', $session->name);
        }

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
