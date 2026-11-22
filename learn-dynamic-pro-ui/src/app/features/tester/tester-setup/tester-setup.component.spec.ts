import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TesterSetupComponent } from './tester-setup.component';

describe('TesterSetupComponent', () => {
  let component: TesterSetupComponent;
  let fixture: ComponentFixture<TesterSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TesterSetupComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TesterSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
