<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Repositories\JamSessionRepository;
use Illuminate\Support\Str;

class JamCodeGenerator
{
    /** Letters and digits that can't be mistaken for one another when read aloud or typed. */
    private const string ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    private const int LENGTH = 6;

    private const int PERMANENT_CODE_MIN_LENGTH = 3;
    private const int PERMANENT_CODE_MAX_LENGTH = 48;
    private const int PERMANENT_CODE_SUFFIX_LENGTH = 4;

    public function __construct(
        private readonly JamSessionRepository $repository,
    ) {}

    public function generateUnusedCode(): string
    {
        do {
            $code = self::generateCode();
        } while ($this->repository->isCodeTaken($code));

        return $code;
    }

    /**
     * A permanent code that reads like the name of the static Jam it is for.
     */
    public function generateUnusedCodeFromName(string $name): string
    {
        $slug = self::slugify($name);
        $code = $slug;

        while ($this->repository->isCodeTaken($code)) {
            $code = sprintf('%s-%s', $slug, Str::lower(Str::random(self::PERMANENT_CODE_SUFFIX_LENGTH)));
        }

        return $code;
    }

    private static function slugify(string $name): string
    {
        $slug = Str::substr(Str::slug($name), 0, self::PERMANENT_CODE_MAX_LENGTH);

        return trim(Str::length($slug) < self::PERMANENT_CODE_MIN_LENGTH ? "jam-$slug" : $slug, '-');
    }

    private static function generateCode(): string
    {
        $lastIndex = strlen(self::ALPHABET) - 1;

        return implode('', array_map(
            static fn (): string => self::ALPHABET[random_int(0, $lastIndex)],
            range(1, self::LENGTH),
        ));
    }
}
