"use client";
import { useState } from 'react';
export const editorSteps = [['general','1. General'],['planes','2. Fechas y precios'],['servicios','3. Servicios y cargos'],['promos','4. Promociones'],['mensaje','5. Mensaje bot'],['revision','6. Revisar']] as const;
export function useOfferEditor() {
  const [step, setStep] = useState('general'), [priceMode, setPriceMode] = useState<'rapida' | 'detalle'>('rapida');
  const [planId, setPlanId] = useState(''), [variantId, setVariantId] = useState(''), [chargeId, setChargeId] = useState(''), [promoId, setPromoId] = useState('');
  return {step, setStep, priceMode, setPriceMode, planId, setPlanId, variantId, setVariantId, chargeId, setChargeId, promoId, setPromoId};
}
