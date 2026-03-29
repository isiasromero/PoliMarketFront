import { TestBed } from '@angular/core/testing';

import { PolimarketService } from './polimarket.service';

describe('PolimarketService', () => {
  let service: PolimarketService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PolimarketService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
