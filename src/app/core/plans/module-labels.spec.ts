import { OFFERED_MODULES, moduleIcon, moduleLabel, planModuleLabel } from './module-labels';
import type { PlanResponse } from './plans.models';

describe('moduleLabel', () => {
  // Wallet es un módulo base del catálogo: sin etiqueta, la tarjeta de precios mostraba "wallet".
  it('el monedero tiene nombre legible en los dos idiomas', () => {
    expect(moduleLabel('wallet', 'en')).toBe('Prepaid wallet');
    expect(moduleLabel('wallet', 'es')).toBe('Monedero prepago');
  });

  // Módulo comercial (Enterprise/Pro o add-on): nunca se muestra el código interno.
  it('financial_insights se llama Financial Insights, tiene ícono propio y se ofrece', () => {
    expect(moduleLabel('financial_insights', 'en')).toBe('Financial Insights');
    expect(moduleLabel('financial_insights', 'es')).toBe('Financial Insights');
    expect(moduleIcon('financial_insights')).not.toBe('apps-outline');
    expect(OFFERED_MODULES).toContain('financial_insights');
  });

  // Módulo comercial de Enterprise (o add-on): la tarjeta de precios mostraba "mileage".
  it('mileage tiene nombre legible en los dos idiomas, ícono propio y se ofrece', () => {
    expect(moduleLabel('mileage', 'en')).toBe('Mileage tracking');
    expect(moduleLabel('mileage', 'es')).toBe('Registro de millaje');
    expect(moduleIcon('mileage')).toBe('car-outline');
    expect(OFFERED_MODULES).toContain('mileage');
  });
});

describe('planModuleLabel', () => {
  const plan = {
    modules: [{ code: 'meetings', labels: { en: { name: 'Meetings', description: '' }, es: { name: 'Reuniones', description: '' } } }],
  } as unknown as PlanResponse;

  it('usa el nombre que manda la API en el idioma activo', () => {
    expect(planModuleLabel(plan, 'meetings', 'en')).toBe('Meetings');
    expect(planModuleLabel(plan, 'meetings', 'es')).toBe('Reuniones');
  });

  it('sin textos de la API cae al diccionario', () => {
    expect(planModuleLabel(plan, 'wallet', 'en')).toBe('Prepaid wallet');
    expect(planModuleLabel({} as PlanResponse, 'meetings', 'es')).toBe('Reuniones por vídeo');
  });
});
