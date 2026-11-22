import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdminTestersComponent } from './admin-testers.component';

describe('AdminTestersComponent', () => {
  let component: AdminTestersComponent;
  let fixture: ComponentFixture<AdminTestersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminTestersComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminTestersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
