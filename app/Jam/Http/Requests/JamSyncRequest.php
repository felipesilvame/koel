<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $device The device the listener syncs from, for an account in the Jam on several
 */
class JamSyncRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'device' => [Rule::sometimes(), Rule::string(), Rule::uuid()],
        ];
    }
}
