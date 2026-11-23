<?php

declare(strict_types=1);

namespace App\Jam\Policies;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamQueueInspector;
use App\Models\Album;
use App\Models\Artist;
use App\Models\RadioStation;
use App\Models\Song;
use App\Models\User;

/**
 * Anonymous guests only ever listen: they can follow the session and look at what it plays, never change it.
 */
class JamSessionPolicy
{
    public function __construct(
        private readonly JamQueueInspector $queueInspector,
    ) {}

    public function view(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return $session->is_active && $session->hasListener($listener);
    }

    public function join(User $user, JamSession $session): bool
    {
        return $session->is_active && $session->host->organization_id === $user->organization_id;
    }

    /**
     * Anyone who knows the code can listen without an account, unless the host turned that off.
     */
    public function joinAnonymously(?User $user, JamSession $session): bool
    {
        return $session->is_active && $session->allow_anonymous_guests;
    }

    public function control(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return (
            $this->participates($listener, $session)
            && ($session->isHostedBy($listener) || $session->allow_guest_control)
        );
    }

    public function addToQueue(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return (
            $this->control($listener, $session)
            || $this->participates($listener, $session) && $session->allow_guest_queue
        );
    }

    public function manage(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return $session->is_active && $session->isHostedBy($listener);
    }

    /**
     * A static Jam's room takes its settings from the static Jam, and outlives whoever hosts it.
     */
    public function configure(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return $this->manage($listener, $session) && !$session->isStatic();
    }

    public function close(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return $this->configure($listener, $session);
    }

    public function listenToSong(User|AnonymousGuest $listener, JamSession $session, Song $song): bool
    {
        return $this->view($listener, $session) && $this->queueInspector->hasSong($session, $song);
    }

    public function viewArtist(User|AnonymousGuest $listener, JamSession $session, Artist $artist): bool
    {
        return $this->view($listener, $session) && $this->queueInspector->hasSongsOfArtist($session, $artist);
    }

    public function viewAlbum(User|AnonymousGuest $listener, JamSession $session, Album $album): bool
    {
        return $this->view($listener, $session) && $this->queueInspector->hasSongsOfAlbum($session, $album);
    }

    /**
     * The public stations that the host's library offers, never the host's private ones.
     */
    public function listenToRadio(User|AnonymousGuest $listener, JamSession $session, RadioStation $station): bool
    {
        return $this->view($listener, $session) && $station->is_public && $session->host->can('access', $station);
    }

    private function participates(User|AnonymousGuest $listener, JamSession $session): bool
    {
        return $listener instanceof User && $this->view($listener, $session);
    }
}
