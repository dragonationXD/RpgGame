import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en';
import { es } from '../src/i18n/es';
import { I18nManager, t } from '../src/i18n/I18nManager';

describe('I18n bilingual parity', () => {
  it('has identical keys between en and es dictionaries with non-empty values', () => {
    const enKeys = Object.keys(en).sort();
    const esKeys = Object.keys(es).sort();

    expect(esKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(en[key as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect(es[key as keyof typeof es].trim().length).toBeGreaterThan(0);
    }
  });

  it('interpolates parameters and switches locales at runtime', () => {
    I18nManager.setLocale('en', false);
    expect(t('toast.pickedUp', { item: 'Scrap Metal', qty: 3 })).toBe(
      'Picked up: Scrap Metal x3',
    );

    I18nManager.setLocale('es', false);
    expect(t('toast.pickedUp', { item: 'Chatarra Metálica', qty: 3 })).toBe(
      'Recogiste: Chatarra Metálica x3',
    );

    const toggled = I18nManager.toggleLocale();
    expect(toggled).toBe('en');
    expect(I18nManager.getLocale()).toBe('en');
  });
});
