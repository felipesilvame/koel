<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('static_jams', static function (Blueprint $table): void {
            $table->string('id', 26)->charset('ascii')->primary();
            $table->unsignedInteger('user_id');
            $table->string('code', 64)->charset('ascii')->unique();
            $table->string('name', 120);
            $table->string('description', 256)->nullable();
            $table->string('theme', 64)->nullable();
            $table->string('og_image')->nullable();
            $table->string('logo')->nullable();
            $table->boolean('is_active')->default(true);
            $table->json('settings')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'is_active']);

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete()->cascadeOnUpdate();
        });
    }
};
