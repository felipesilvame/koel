<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('jam_sessions', static function (Blueprint $table): void {
            $table->boolean('allow_anonymous_guests')->default(true)->after('allow_guest_control');
        });
    }
};
