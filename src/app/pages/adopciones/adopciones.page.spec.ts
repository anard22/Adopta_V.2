import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdopcionesPage } from './adopciones.page';

describe('AdopcionesPage', () => {
  let component: AdopcionesPage;
  let fixture: ComponentFixture<AdopcionesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AdopcionesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
