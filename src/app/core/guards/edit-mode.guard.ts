import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { EditModeService } from '../services/edit-mode.service';

/** Redirects to the home page whenever Edit Mode is disabled. */
export const editModeGuard: CanActivateFn = () => {
  const editMode = inject(EditModeService);
  if (editMode.isEditModeEnabled()) return true;
  return inject(Router).createUrlTree(['/']);
};
