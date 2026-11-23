<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Jam\Http\Requests\Concerns\ValidatesStaticJamData;
use App\Jam\Models\StaticJam;
use App\Jam\Values\StaticJamUpdateData;
use App\Models\User;
use Illuminate\Validation\Rule;

class StaticJamUpdateRequest extends Request
{
    use ValidatesStaticJamData;

    /** @inheritdoc */
    public function rules(): array
    {
        /** @var StaticJam $staticJam */
        $staticJam = $this->route('staticJam');

        /** @var User $user */
        $user = $this->user();

        return [
            'name' => [Rule::sometimes(), Rule::required(), Rule::string()->max(120)],
            'code' => [Rule::sometimes(), Rule::required(), ...self::codeRules($staticJam)],
            'is_active' => [
                Rule::sometimes(),
                Rule::prohibitedIf($user->cannot('administer', StaticJam::class)),
                Rule::boolean(),
            ],
            ...self::brandingRules(),
            ...self::settingRules(),
        ];
    }

    public function toDto(): StaticJamUpdateData
    {
        return StaticJamUpdateData::make(
            attributes: $this->safe()->only(['name', 'code', 'description', 'theme', 'is_active']),
            settings: $this->settingChanges(),
            logo: $this->optionalImageInput('logo'),
            ogImage: $this->optionalImageInput('og_image'),
        );
    }
}
