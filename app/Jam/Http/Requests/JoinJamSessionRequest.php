<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use Illuminate\Validation\Rule;

/**
 * @property-read string $code
 */
class JoinJamSessionRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'code' => [Rule::required(), Rule::string()->max(64)],
        ];
    }
}
