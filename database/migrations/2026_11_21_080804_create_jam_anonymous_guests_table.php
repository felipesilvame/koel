<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('jam_anonymous_guests', static function (Blueprint $table): void {
            $table->id();
            $table->string('public_id', 36)->charset('ascii')->unique();
            $table->unsignedBigInteger('jam_session_id');
            $table->string('name', 64);
            $table->timestamps();

            $table->index('jam_session_id');

            $table
                ->foreign('jam_session_id')
                ->references('id')
                ->on('jam_sessions')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }
};
