/**
 * @license
 * Copyright Akveo. All Rights Reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

// This file is required by karma.conf.js and loads recursively all the .spec and framework files

import 'zone.js';
import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

// Unfortunately there's no typing for the `__karma__` variable. Just declare it as any.
declare const __karma__: any;

// Prevent Karma from running prematurely.
__karma__.loaded = function () {};

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(), {
    teardown: { destroyAfterEach: false },
},
);
// Charge explicitement les fichiers de test : la détection automatique par
// "include" (glob **/*.spec.ts) ne fonctionne pas dans cette configuration
// (bug/incompatibilité du builder karma avec Angular 16 sur ce projet).
// À retirer si la détection automatique est un jour réparée.
import './app/sanity.spec';
import './app/@core/guards/auth.guard.spec';
import './app/@core/guards/must-change-password.guard.spec';
import './app/@core/guards/role.guard.spec';
import './app/@core/interceptors/error.interceptor.spec';
import './app/@core/interceptors/jwt.interceptor.spec';
import './app/@core/services/technical/auth.service.spec';

// Finally, start Karma to run the tests.
__karma__.start();
