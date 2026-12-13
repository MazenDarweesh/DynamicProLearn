import { Injectable, inject } from '@angular/core';
import { AuthService } from '../platform-core/auth.service';

@Injectable({
  providedIn: 'root'
})
export class CopilotNetworkService {
  private authService = inject(AuthService);

  private _aiBaseUrl = this.detectDefaultAiUrl();
  private _backendBaseUrl = this.detectDefaultBackendUrl();

  get aiBaseUrl(): string {
    return this._aiBaseUrl;
  }

  get backendBaseUrl(): string {
    return this._backendBaseUrl;
  }

  normalizeTunnelUrl(url: string): string {
    let clean = url.trim().replace(/[<>]/g, '').replace(/\/+$/, '');
    if (clean.includes('.devtunnels.ms')) {
      clean = clean.replace(/^http:\/\//i, 'https://').replace(/:80(?=\/|$)/, '');
      if (!clean.startsWith('http')) {
        clean = 'https://' + clean;
      }
    }
    return clean;
  }

  private isLocalHostname(hostname: string): boolean {
    const h = (hostname || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
  }

  protected getWindowLocation(): { host: string; hostname: string; origin: string; port?: string } | null {
    return typeof window !== 'undefined' ? window.location : null;
  }

  protected getScriptSources(): string[] {
    if (typeof document === 'undefined') return [];
    return Array.from(document.querySelectorAll('script[src]'))
      .map(s => (s as HTMLScriptElement).src)
      .filter(Boolean);
  }

  detectDefaultAiUrl(): string {
    const loc = this.getWindowLocation();
    if (loc) {
      const scripts = this.getScriptSources();
      const tunnelScript = scripts.find(src => src.includes('.devtunnels.ms'));
      if (tunnelScript) {
        try {
          const parsed = new URL(tunnelScript);
          return `https://${parsed.host.replace(/-(?:4200|5115)\./, '-8000.')}`;
        } catch {}
      }
      if (loc.host.includes('.devtunnels.ms')) {
        return `https://${loc.host.replace(/-(?:4200|5115)\./, '-8000.')}`;
      }

      const copilotScript = scripts.find(src => src.includes('lms-copilot'));
      if (copilotScript) {
        try {
          const parsed = new URL(copilotScript, loc.origin);
          if (
            (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
            !this.isLocalHostname(parsed.hostname)
          ) {
            return `${parsed.origin}/ai`;
          }
        } catch {}
      }

      if (this.isLocalHostname(loc.hostname)) {
        return 'http://localhost:8000';
      }

      if (loc.origin && loc.origin !== 'null') {
        return `${loc.origin}/ai`;
      }
    }
    return 'http://localhost:8000';
  }

  detectDefaultBackendUrl(): string {
    const loc = this.getWindowLocation();
    if (loc) {
      const scripts = this.getScriptSources();
      const tunnelScript = scripts.find(src => src.includes('.devtunnels.ms'));
      if (tunnelScript) {
        try {
          const parsed = new URL(tunnelScript);
          const backendUrl = `https://${parsed.host.replace(/-(?:4200|8000)\./, '-5115.')}`;
          this.authService.setBackendUrl(backendUrl);
          return backendUrl;
        } catch {}
      }
      if (loc.host.includes('.devtunnels.ms')) {
        const backendUrl = `https://${loc.host.replace(/-(?:4200|8000)\./, '-5115.')}`;
        this.authService.setBackendUrl(backendUrl);
        return backendUrl;
      }

      const copilotScript = scripts.find(src => src.includes('lms-copilot'));
      if (copilotScript) {
        try {
          const parsed = new URL(copilotScript, loc.origin);
          const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
          const isSameOrigin = parsed.origin === loc.origin;
          const locPort = loc.port ?? (loc.host.includes(':') ? loc.host.split(':')[1] : '');
          const isSameLocalPort =
            this.isLocalHostname(parsed.hostname) &&
            this.isLocalHostname(loc.hostname) &&
            parsed.port === locPort;
          const isNgServeLocal =
            this.isLocalHostname(parsed.hostname) &&
            parsed.port === '4200' &&
            (isSameOrigin || isSameLocalPort);

          if (isHttp && !isSameOrigin && !isSameLocalPort && !isNgServeLocal) {
            this.authService.setBackendUrl(parsed.origin);
            return parsed.origin;
          }
        } catch {}
      }
    }
    return '';
  }

  setBaseUrls(aiUrl?: string, backendUrl?: string): void {
    if (aiUrl) {
      const cleanAi = this.normalizeTunnelUrl(aiUrl);
      if (cleanAi) {
        this._aiBaseUrl = cleanAi;
      }
    }
    if (backendUrl) {
      const cleanBackend = this.normalizeTunnelUrl(backendUrl);
      if (cleanBackend) {
        this._backendBaseUrl = cleanBackend;
        this.authService.setBackendUrl(cleanBackend);
      }
    }
  }

  getAiBaseUrl(): string {
    return this._aiBaseUrl;
  }
}
