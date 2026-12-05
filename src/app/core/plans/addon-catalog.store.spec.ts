import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AddOnCatalogStore } from './addon-catalog.store';
import { PlansService } from './plans.service';
import type { PublicAddOn } from './addons.models';

const ADDON: PublicAddOn = {
  code: 'addon.external_drive',
  category: 'feature',
  labels: { en: { name: 'External Drive', description: 'Your own cloud' }, es: { name: 'Nube externa', description: 'Tu nube' } },
  monthlyUsd: 9,
  yearlyUsd: 90,
  allowsQuantity: false,
  mutexGroup: null,
  grants: [{ key: 'feature.external_drive', valueType: 'Bool', amount: 'True', mergeStrategy: 'Or' }],
  purchasableOn: ['pro'],
  includedIn: ['enterprise'],
};

describe('AddOnCatalogStore', () => {
  function setup(getPublicAddOns: () => unknown) {
    TestBed.configureTestingModule({ providers: [{ provide: PlansService, useValue: { getPublicAddOns } }] });
    return TestBed.inject(AddOnCatalogStore);
  }

  afterEach(() => TestBed.resetTestingModule());

  it('loads the public add-ons once', () => {
    let calls = 0;
    const store = setup(() => {
      calls += 1;
      return of([ADDON]);
    });

    store.load();
    store.load();

    expect(store.addOns().map(a => a.code)).toEqual(['addon.external_drive']);
    expect(calls).toBe(1);
  });

  it('an empty list or an older backend leaves nothing to show', () => {
    const store = setup(() => of(null));

    store.load();

    expect(store.addOns()).toEqual([]);
    expect(store.hasError()).toBe(false);
  });

  it('a failure can be retried', () => {
    let fail = true;
    const store = setup(() => (fail ? throwError(() => new Error('down')) : of([ADDON])));

    store.load();
    expect(store.hasError()).toBe(true);

    fail = false;
    store.load(true);
    expect(store.hasError()).toBe(false);
    expect(store.addOns().length).toBe(1);
  });
});
