<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use Illuminate\Validation\Rule;

class StaticJamQuotaUpdateRequest extends Request
{
    private const int HIGHEST_LIMIT = 1_000;

    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'can_create_static_jams' => [Rule::sometimes(), Rule::boolean()],
            'max_static_jams' => [
                Rule::sometimes(),
                Rule::numeric()->integer()->min(0)->max(self::HIGHEST_LIMIT),
            ],
        ];
    }

    /** @return array{can_create_static_jams?: bool, max_static_jams?: int} */
    public function changes(): array
    {
        return $this->safe()->only(['can_create_static_jams', 'max_static_jams']);
    }
}
