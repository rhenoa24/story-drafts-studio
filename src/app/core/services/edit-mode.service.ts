import { Injectable, signal } from '@angular/core';

/** The client-side keyword reveals the edit toggle; it is not access control. */
@Injectable({ providedIn: 'root' })
export class EditModeService {
    readonly isEditModeEnabled = signal(false);
    readonly isEditModeToggleUnlocked = signal(false);

    unlockEditModeToggle(keyword: string): boolean {
        if (keyword !== 'kokoro') return false;
        this.isEditModeToggleUnlocked.set(true);
        return true;
    }

    toggleEditMode(): void {
        if (!this.isEditModeToggleUnlocked()) return;
        this.isEditModeEnabled.update((enabled) => !enabled);
    }
}