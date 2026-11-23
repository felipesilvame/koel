<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('jam_sessions', static function (Blueprint $table): void {
            $table->string('code', 64)->charset('ascii')->change();
        });

        Schema::table('jam_sessions', static function (Blueprint $table): void {
            $table->string('static_jam_id', 26)->charset('ascii')->nullable()->unique()->after('code');

            $table
                ->foreign('static_jam_id')
                ->references('id')
                ->on('static_jams')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }
};
