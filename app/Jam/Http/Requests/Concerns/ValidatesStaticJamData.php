<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests\Concerns;

use App\Http\Requests\API\Concerns\ValidatesOptionalImage;
use App\Jam\Enums\RoomTheme;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $name
 * @property-read ?string $code
 * @property-read ?string $description
 * @property-read ?string $theme
 * @property-read ?string $logo
 * @property-read ?string $og_image
 * @property-read ?array<string, bool> $settings
 */
trait ValidatesStaticJamData
{
    use ValidatesOptionalImage;

    protected function prepareForValidation(): void
    {
        if ($this->filled('code')) {
            $this->merge(['code' => Str::lower($this->string('code')->toString())]);
        }
    }

    /** @return array<string, array<mixed>> */
    private static function brandingRules(): array
    {
        return [
            'description' => [Rule::sometimes(), Rule::nullable(), Rule::string()->max(256)],
            'theme' => [Rule::sometimes(), Rule::nullable(), Rule::enum(RoomTheme::class)],
            'logo' => self::uploadedImageRules(),
            'og_image' => self::uploadedImageRules(),
        ];
    }

    /**
     * The image storage also reads URLs and files on the server, which are not for users to name.
     *
     * @return array<mixed>
     */
    private static function uploadedImageRules(): array
    {
        return [Rule::string()->startsWith('data:image/'), ...self::optionalImageRules()];
    }

    /** @return array<string, array<mixed>> */
    private static function settingRules(): array
    {
        return [
            'settings' => [Rule::sometimes(), Rule::array()],
            'settings.allow_guest_queue' => [Rule::sometimes(), Rule::boolean()],
            'settings.allow_guest_control' => [Rule::sometimes(), Rule::boolean()],
            'settings.allow_anonymous_guests' => [Rule::sometimes(), Rule::boolean()],
            'settings.auto_pause_when_empty' => [Rule::sometimes(), Rule::boolean()],
        ];
    }

    /**
     * Every Jam is joined by its code, so a permanent code can't be one that another Jam has, static or not.
     *
     * @return array<mixed>
     */
    private static function codeRules(?StaticJam $staticJam = null): array
    {
        return [
            Rule::string()->min(3)->max(64),
            Rule::regex('/^[a-z0-9]+(?:-[a-z0-9]+)*$/'),
            Rule::unique(JamSession::class, 'code')->ignore($staticJam?->session),
        ];
    }

    /** @return array<string, bool> */
    private function settingChanges(): array
    {
        return array_map(static fn (mixed $value): bool => (bool) $value, $this->validated('settings', []));
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'code.regex' => __('jam.static_code_format'),
            'code.unique' => __('jam.static_code_taken'),
        ];
    }
}
