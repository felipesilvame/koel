<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Jam\Http\Requests\Concerns\ValidatesStaticJamData;
use App\Jam\Values\StaticJamCreateData;
use App\Jam\Values\StaticJamSettings;
use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $owner_id The public id of the user an admin creates the static Jam for
 */
class StaticJamStoreRequest extends Request
{
    use ValidatesStaticJamData;

    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'name' => [Rule::required(), Rule::string()->max(120)],
            'code' => [Rule::sometimes(), Rule::nullable(), ...self::codeRules()],
            'owner_id' => [
                Rule::sometimes(),
                Rule::nullable(),
                Rule::string(),
                Rule::exists(User::class, 'public_id'),
            ],
            ...self::brandingRules(),
            ...self::settingRules(),
        ];
    }

    public function toDto(): StaticJamCreateData
    {
        return StaticJamCreateData::make(
            name: $this->name,
            code: $this->code,
            description: $this->description,
            theme: $this->theme,
            logo: $this->optionalImageInput('logo'),
            ogImage: $this->optionalImageInput('og_image'),
            settings: StaticJamSettings::make()->merge($this->settingChanges()),
        );
    }
}
