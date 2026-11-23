<?php

declare(strict_types=1);

namespace App\Jam\Casts;

use App\Jam\Models\StaticJam;
use App\Jam\Values\StaticJamSettings;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Support\Arr;

/**
 * @implements CastsAttributes<StaticJamSettings, StaticJamSettings>
 */
class StaticJamSettingsCast implements CastsAttributes
{
    /**
     * @param StaticJam $model
     * @param ?string $value
     */
    public function get($model, string $key, $value, array $attributes): StaticJamSettings
    {
        return StaticJamSettings::fromArray(Arr::wrap(json_decode((string) $value, associative: true)));
    }

    /**
     * @param StaticJam $model
     * @param ?StaticJamSettings $value
     */
    public function set($model, string $key, $value, array $attributes): string
    {
        return json_encode(($value ?? StaticJamSettings::make())->toArray(), JSON_THROW_ON_ERROR);
    }
}
