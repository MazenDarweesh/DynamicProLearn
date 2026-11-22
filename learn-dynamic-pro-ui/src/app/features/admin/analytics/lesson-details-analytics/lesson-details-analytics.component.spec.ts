import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { LessonDetailsAnalyticsComponent } from './lesson-details-analytics.component';

describe('LessonDetailsAnalyticsComponent', () => {
  let component: LessonDetailsAnalyticsComponent;
  let fixture: ComponentFixture<LessonDetailsAnalyticsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonDetailsAnalyticsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: 'test-lesson-id' }) },
            paramMap: of(convertToParamMap({ id: 'test-lesson-id' })),
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(LessonDetailsAnalyticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
