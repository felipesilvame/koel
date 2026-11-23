<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use Illuminate\Validation\Rule;

/**
 * @property-read string $code
 * @property-read string $name The name the other participants see
 */
class JoinJamAsAnonymousGuestRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'code' => [Rule::required(), Rule::string()->max(64)],
            'name' => [Rule::required(), Rule::string()->max(64)],
        ];
    }
}
