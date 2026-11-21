<?php

declare(strict_types=1);

namespace App\Jam\Http\Middleware;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Repositories\AnonymousGuestRepository;
use Closure;
use Illuminate\Contracts\Auth\Factory as AuthFactory;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * An audio element can't send a token, so guests stream through signed URLs that name them. The guest must
 * still exist: once they leave or are removed, their URLs stop working even before they expire.
 */
class AuthenticateAnonymousGuestStream
{
    public function __construct(
        private readonly AuthFactory $auth,
        private readonly AnonymousGuestRepository $guestRepository,
    ) {}

    /**
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->hasValidRelativeSignatureWhileIgnoring(['time']), Response::HTTP_FORBIDDEN);

        $guest = $this->guestRepository->findOneByPublicId($request->string('guest')->toString());

        abort_unless((bool) $guest, Response::HTTP_UNAUTHORIZED);

        $this->auth->guard(AnonymousGuest::GUARD)->setUser($guest);
        $this->auth->shouldUse(AnonymousGuest::GUARD);

        return $next($request);
    }
}
