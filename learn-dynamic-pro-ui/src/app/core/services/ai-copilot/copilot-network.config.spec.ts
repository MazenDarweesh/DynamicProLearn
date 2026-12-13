import { TestBed } from '@angular/core/testing';
import { CopilotNetworkService } from './copilot-network.config';
import { AuthService } from '../platform-core/auth.service';

describe('CopilotNetworkService - URL auto-detection', () => {
  let service: CopilotNetworkService;
  let mockAuthService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    mockAuthService = jasmine.createSpyObj<AuthService>('AuthService', ['setBackendUrl']);

    TestBed.configureTestingModule({
      providers: [
        CopilotNetworkService,
        { provide: AuthService, useValue: mockAuthService },
      ],
    });

    service = TestBed.inject(CopilotNetworkService);
    mockAuthService.setBackendUrl.calls.reset();
  });

  function mockEnv(
    location: { host: string; hostname: string; origin: string },
    scripts: string[]
  ) {
    spyOn<any>(service, 'getWindowLocation').and.returnValue(location);
    spyOn<any>(service, 'getScriptSources').and.returnValue(scripts);
  }

  describe('detectDefaultAiUrl()', () => {
    it('preserves .devtunnels.ms script derivation', () => {
      mockEnv(
        { host: 'erp.company.com', hostname: 'erp.company.com', origin: 'https://erp.company.com' },
        ['https://abc-4200.devtunnels.ms/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultAiUrl()).toBe('https://abc-8000.devtunnels.ms');
    });

    it('preserves .devtunnels.ms window.location derivation', () => {
      mockEnv(
        {
          host: 'abc-5115.devtunnels.ms',
          hostname: 'abc-5115.devtunnels.ms',
          origin: 'https://abc-5115.devtunnels.ms',
        },
        []
      );

      expect(service.detectDefaultAiUrl()).toBe('https://abc-8000.devtunnels.ms');
    });

    it('derives <script-origin>/ai for embedded production bundle on an ERP host', () => {
      mockEnv(
        { host: 'erp.company.com', hostname: 'erp.company.com', origin: 'https://erp.company.com' },
        ['https://lms.company.com/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultAiUrl()).toBe('https://lms.company.com/ai');
    });

    it('derives <script-origin>/ai even when ERP host is localhost but script is hosted on production domain', () => {
      mockEnv(
        { host: 'localhost:4300', hostname: 'localhost', origin: 'http://localhost:4300' },
        ['https://lms.company.com/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultAiUrl()).toBe('https://lms.company.com/ai');
    });

    it('keeps http://localhost:8000 when running locally on localhost or 127.0.0.1', () => {
      mockEnv(
        { host: 'localhost:4200', hostname: 'localhost', origin: 'http://localhost:4200' },
        ['http://localhost:4200/main.js']
      );
      expect(service.detectDefaultAiUrl()).toBe('http://localhost:8000');

      (service as any).getWindowLocation.and.returnValue({
        host: '127.0.0.1:4200',
        hostname: '127.0.0.1',
        origin: 'http://127.0.0.1:4200',
      });
      expect(service.detectDefaultAiUrl()).toBe('http://localhost:8000');
    });

    it('returns <window.location.origin>/ai when LMS SPA runs on a production domain', () => {
      mockEnv(
        { host: 'lms.company.com', hostname: 'lms.company.com', origin: 'https://lms.company.com' },
        ['https://lms.company.com/main-XYZ.js']
      );

      expect(service.detectDefaultAiUrl()).toBe('https://lms.company.com/ai');
    });
  });

  describe('detectDefaultBackendUrl()', () => {
    it('preserves .devtunnels.ms script derivation and notifies AuthService', () => {
      mockEnv(
        { host: 'erp.company.com', hostname: 'erp.company.com', origin: 'https://erp.company.com' },
        ['https://abc-4200.devtunnels.ms/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultBackendUrl()).toBe('https://abc-5115.devtunnels.ms');
      expect(mockAuthService.setBackendUrl).toHaveBeenCalledWith('https://abc-5115.devtunnels.ms');
    });

    it('preserves .devtunnels.ms window.location derivation and notifies AuthService', () => {
      mockEnv(
        {
          host: 'abc-4200.devtunnels.ms',
          hostname: 'abc-4200.devtunnels.ms',
          origin: 'https://abc-4200.devtunnels.ms',
        },
        []
      );

      expect(service.detectDefaultBackendUrl()).toBe('https://abc-5115.devtunnels.ms');
      expect(mockAuthService.setBackendUrl).toHaveBeenCalledWith('https://abc-5115.devtunnels.ms');
    });

    it('derives script origin and sets AuthService backendUrl when embedded cross-origin from production LMS', () => {
      mockEnv(
        { host: 'erp.company.com', hostname: 'erp.company.com', origin: 'https://erp.company.com' },
        ['https://lms.company.com/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultBackendUrl()).toBe('https://lms.company.com');
      expect(mockAuthService.setBackendUrl).toHaveBeenCalledWith('https://lms.company.com');
    });

    it('returns empty string for same-origin LMS SPA', () => {
      mockEnv(
        { host: 'lms.company.com', hostname: 'lms.company.com', origin: 'https://lms.company.com' },
        ['https://lms.company.com/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultBackendUrl()).toBe('');
      expect(mockAuthService.setBackendUrl).not.toHaveBeenCalled();
    });

    it('returns empty string when running local ng serve dev proxy', () => {
      mockEnv(
        { host: 'localhost:4200', hostname: 'localhost', origin: 'http://localhost:4200' },
        ['http://localhost:4200/lms-copilot.bundle.js']
      );

      expect(service.detectDefaultBackendUrl()).toBe('');
      expect(mockAuthService.setBackendUrl).not.toHaveBeenCalled();
    });
  });
});
