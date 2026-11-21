<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Jam\Values\JamSessionSettings;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $name
 */
class JamSessionSettingsRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'name' => [Rule::sometimes(), Rule::nullable(), Rule::string()->max(191)],
            'allow_guest_queue' => [Rule::sometimes(), Rule::boolean()],
            'allow_guest_control' => [Rule::sometimes(), Rule::boolean()],
            'allow_anonymous_guests' => [Rule::sometimes(), Rule::boolean()],
        ];
    }

    public function toSettings(): JamSessionSettings
    {
        return JamSessionSettings::make(
            name: $this->filled('name') ? $this->name : null,
            allowGuestQueue: $this->has('allow_guest_queue') ? $this->boolean('allow_guest_queue') : null,
            allowGuestControl: $this->has('allow_guest_control') ? $this->boolean('allow_guest_control') : null,
            allowAnonymousGuests: $this->has('allow_anonymous_guests')
                ? $this->boolean('allow_anonymous_guests')
                : null,
        );
    }
}
