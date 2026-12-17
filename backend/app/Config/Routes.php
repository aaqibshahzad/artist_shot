<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'Home::index');

$routes->group('', ['filter' => 'cors'], static function (RouteCollection $routes): void {
    $routes->resource('users', [
        'controller'  => 'Users',
        'only'        => ['index', 'show', 'create', 'update', 'delete'],
        'placeholder' => '(:num)',
    ]);

    // Browser preflight requests (OPTIONS) must match a route, otherwise they get a 404.
    $routes->options('users', static function () {});
    $routes->options('users/(:any)', static function () {});
});
