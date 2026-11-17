import { Country, State, City } from 'country-state-city'
import type { ICountry, IState, ICity } from 'country-state-city'
import type { CurrencyConfig, ProjectAddress } from '../types/project'

export interface CountryOption {
  code: string
  name: string
  flag?: string
}

export interface StateOption {
  code: string
  name: string
}

export interface CityOption {
  name: string
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
  { code: 'USD', symbol: '$', name: 'US Dollar (USD)' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (GBP)' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham (AED)' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar (CAD)' },
  { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar (AUD)' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY)' },
]

export function getAllCountries(): CountryOption[] {
  const countries = Country.getAllCountries()
  return countries.map((c: ICountry) => ({
    code: c.isoCode,
    name: c.name,
    flag: c.flag,
  }))
}

export function getStatesForCountry(countryCode: string): StateOption[] {
  if (!countryCode) return []
  const states = State.getStatesOfCountry(countryCode)
  return states.map((s: IState) => ({
    code: s.isoCode,
    name: s.name,
  }))
}

export function getCitiesForState(countryCode: string, stateCode: string): CityOption[] {
  if (!countryCode || !stateCode) return []
  const cities = City.getCitiesOfState(countryCode, stateCode)
  return cities.map((c: ICity) => ({
    name: c.name,
  }))
}

export function getCountryName(countryCode: string): string {
  if (!countryCode) return ''
  const c = Country.getCountryByCode(countryCode)
  return c ? c.name : countryCode
}

export function getStateName(countryCode: string, stateCode: string): string {
  if (!countryCode || !stateCode) return ''
  const s = State.getStateByCodeAndCountry(stateCode, countryCode)
  return s ? s.name : stateCode
}

export function getPostalLabel(countryCode: string): string {
  if (countryCode === 'IN') return 'PIN Code'
  if (countryCode === 'US') return 'ZIP Code'
  if (countryCode === 'GB' || countryCode === 'CA') return 'Postcode'
  return 'Postal / ZIP Code'
}

export function validatePostalCode(code: string, countryCode: string): { isValid: boolean; error?: string } {
  const trimmed = code.trim()
  if (!trimmed) {
    return { isValid: false, error: `${getPostalLabel(countryCode)} is required` }
  }

  if (countryCode === 'IN') {
    const pinRegex = /^[1-9][0-9]{5}$/
    if (!pinRegex.test(trimmed)) {
      return { isValid: false, error: 'Please enter a valid 6-digit Indian PIN code' }
    }
  }

  if (countryCode === 'US') {
    const zipRegex = /^\d{5}(-\d{4})?$/
    if (!zipRegex.test(trimmed)) {
      return { isValid: false, error: 'Please enter a valid 5-digit US ZIP code' }
    }
  }

  return { isValid: true }
}

export function formatAddress(address: Partial<ProjectAddress>): string {
  if (!address) return ''
  const parts = [
    address.streetAddress,
    address.locality,
    address.city,
    address.stateName,
    address.postalCode ? `${address.postalLabel || 'PIN'}: ${address.postalCode}` : '',
    address.countryName,
  ].filter(Boolean)
  return parts.join(', ')
}

export function formatCurrencyAmount(amount: number, currency: CurrencyConfig | string = 'INR'): string {
  const code = typeof currency === 'string' ? currency : currency.code
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    const symbol = typeof currency === 'string' ? (currency === 'INR' ? '₹' : '$') : currency.symbol
    return `${symbol}${amount.toLocaleString()}`
  }
}
