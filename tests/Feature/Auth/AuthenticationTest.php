<?php

use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

test('login screens identify their portal', function () {
    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('portal', 'client')
            ->where('mode', 'login')
            ->where('loginAction', route('login.store')),
        );

    $this->get('/admin_login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('portal', 'command')
            ->where('mode', 'login')
            ->where('loginAction', route('admin.login.store')),
        );
});

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('administrators can authenticate through the command portal', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->post('/admin_login', [
        'email' => $admin->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($admin);
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('clients cannot authenticate through the command portal', function () {
    $client = User::factory()->create();

    $response = $this->from('/admin_login')->post('/admin_login', [
        'email' => $client->email,
        'password' => 'password',
    ]);

    $this->assertGuest();
    $response->assertRedirect('/admin_login');
    $response->assertSessionHasErrors('email');
});

test('clients with two factor enabled cannot enter the command portal challenge', function () {
    $client = User::factory()->withTwoFactor()->create();

    $response = $this->post('/admin_login', [
        'email' => $client->email,
        'password' => 'password',
    ]);

    $this->assertGuest();
    $response->assertRedirect(route('admin.login'));
    $response->assertSessionHasErrors('email');
    expect(session()->has('login.id'))->toBeFalse();
});

test('administrator two factor challenge retains the command portal label', function () {
    $admin = User::factory()->admin()->withTwoFactor()->create();

    $this->post('/admin_login', [
        'email' => $admin->email,
        'password' => 'password',
    ])->assertRedirect(route('two-factor.login'));

    $this->get(route('two-factor.login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/two-factor-challenge')
            ->where('portal', 'command')
            ->where('mode', 'login'),
        );
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited', function () {
    $user = User::factory()->create();

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});
