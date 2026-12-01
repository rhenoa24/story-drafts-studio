import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withViewTransitions({
        onViewTransitionCreated: ({ transition, from, to }) => {
          const fromPath = from.root.firstChild?.routeConfig?.path;
          const toPath = to.root.firstChild?.routeConfig?.path;
          const isWelcomeCollectionsTransition =
            (fromPath === '' && toPath === 'collections') ||
            (fromPath === 'collections' && toPath === '');
          if (!isWelcomeCollectionsTransition) {
            transition.skipTransition();
          }
        },
      }),
    ),
  ],
};
