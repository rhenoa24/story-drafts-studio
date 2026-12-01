import { Injectable, isDevMode } from '@angular/core';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '']);

/**
 * Story Drafts Studio has no backend: Edit Mode only makes sense while
 * running locally. Hosted deployments start in Reading Mode but can be
 * manually unlocked for exporting project files.
 *
 * Detection is intentionally simple: localhost and development builds enable
 * Edit Mode automatically; other hosts require the client-side keyword.
 */
@Injectable({ providedIn: 'root' })
export class EditModeService {
    isEditModeEnabled: boolean = this.detect();

    enableWithKeyword(keyword: string): boolean {
        if (keyword !== 'kokoro') return false;
        this.isEditModeEnabled = true;
        return true;
    }

    private detect(): boolean {
        if (isDevMode()) return true;
        if (typeof window === 'undefined') return false;
        return LOCAL_HOSTNAMES.has(window.location.hostname);
    }
}