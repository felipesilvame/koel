<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Helpers\Uuid;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Jam\Repositories\JamSessionRepository;
use App\Jam\Repositories\StaticJamRepository;
use App\Jam\Values\StaticJamCreateData;
use App\Jam\Values\StaticJamUpdateData;
use App\Models\User;
use App\Services\Image\ImageStorage;
use App\Values\ImageWritingConfig;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class StaticJamService
{
    private const int LOGO_MAX_WIDTH = 640;
    private const int OG_IMAGE_MAX_WIDTH = 1200;

    public function __construct(
        private readonly StaticJamRepository $repository,
        private readonly JamSessionRepository $sessionRepository,
        private readonly JamSessionService $sessionService,
        private readonly StaticJamQuotaService $quotaService,
        private readonly JamCodeGenerator $codeGenerator,
        private readonly ImageStorage $imageStorage,
    ) {}

    /**
     * The limit that counts is the creator's: an admin can give a user a room beyond the user's own limit.
     */
    public function createStaticJam(User $creator, User $owner, StaticJamCreateData $data): StaticJam
    {
        $quota = $this->quotaService->getQuota($creator);

        throw_if($quota->isUsedUp(), ValidationException::withMessages([
            'quota' => __('jam.static_quota_reached', ['max' => $quota->max]),
        ]));

        $images = [
            ...$this->storeImage('logo', $data->logo, self::LOGO_MAX_WIDTH),
            ...$this->storeImage('og_image', $data->ogImage, self::OG_IMAGE_MAX_WIDTH),
        ];

        return DB::transaction(function () use ($owner, $data, $images): StaticJam {
            /** @var StaticJam $staticJam */
            $staticJam = $owner
                ->staticJams()
                ->create([
                    'name' => $data->name,
                    'code' => $data->code ?? $this->codeGenerator->generateUnusedCodeFromName($data->name),
                    'description' => $data->description,
                    'theme' => $data->theme,
                    'is_active' => true,
                    'settings' => $data->settings,
                    ...$images,
                ]);

            $staticJam
                ->session()
                ->create([
                    ...$staticJam->toSessionAttributes(),
                    'uuid' => Uuid::generate(),
                    'host_id' => $owner->id,
                ]);

            return $staticJam;
        });
    }

    public function updateStaticJam(StaticJam $staticJam, StaticJamUpdateData $data): StaticJam
    {
        $staticJam->update([
            ...$data->attributes,
            'settings' => $staticJam->settings->merge($data->settings),
            ...$this->storeImage('logo', $data->logo, self::LOGO_MAX_WIDTH),
            ...$this->storeImage('og_image', $data->ogImage, self::OG_IMAGE_MAX_WIDTH),
        ]);

        $this->sessionService->bringInLineWith($staticJam);

        return $staticJam;
    }

    public function deleteStaticJam(StaticJam $staticJam): void
    {
        $this->sessionService->closeSession($staticJam->session);
        $staticJam->delete();
    }

    public function deleteStaticJamsOwnedBy(User $user): void
    {
        $this->repository->getAllOwnedBy($user)->each($this->deleteStaticJam(...));
    }

    /**
     * The rooms of others that the user hosts in their absence go back to their owners.
     */
    public function returnRoomsHostedBy(User $user): void
    {
        $this->sessionRepository
            ->getStaticHostedBy($user)
            ->each(static fn (JamSession $session) => $session->update(['host_id' => $session->staticJam->user_id]));
    }

    /**
     * @param ?string $source Image data; null keeps the current image and an empty string removes it
     *
     * @return array<string, ?string>
     */
    private function storeImage(string $attribute, ?string $source, int $maxWidth): array
    {
        return match ($source) {
            null => [],
            '' => [$attribute => null],
            default => [$attribute => $this->storeImageOrReject($attribute, $source, $maxWidth)],
        };
    }

    /**
     * `ValidImageData` lets through files in a format the server can't read, such as HEIC photos.
     */
    private function storeImageOrReject(string $attribute, string $source, int $maxWidth): string
    {
        try {
            return $this->imageStorage->storeImage($source, ImageWritingConfig::make(maxWidth: $maxWidth));
        } catch (Throwable) {
            throw ValidationException::withMessages([
                $attribute => __('validation.image', ['attribute' => $attribute]),
            ]);
        }
    }
}
