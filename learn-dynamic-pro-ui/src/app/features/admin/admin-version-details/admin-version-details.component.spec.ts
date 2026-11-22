import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AdminVersionDetailsComponent } from './admin-version-details.component';

describe('AdminVersionDetailsComponent', () => {
  let component: AdminVersionDetailsComponent;
  let fixture: ComponentFixture<AdminVersionDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminVersionDetailsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: 'test-version-id' }) },
            paramMap: of(convertToParamMap({ id: 'test-version-id' })),
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminVersionDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
