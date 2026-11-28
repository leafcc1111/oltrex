/**
 * Formats a plot area with its measurement unit, displaying "Not specified" if absent.
 */
export function formatPlotAreaDisplay(area?: number | string | null, unit = 'sq. ft.'): string {
  const num = typeof area === 'string' && area !== '' ? Number(area) : area
  if (typeof num === 'number' && !isNaN(num) && num > 0) {
    return `${num.toLocaleString()} ${unit}`
  }
  return 'Not specified'
}

/**
 * Formats plot boundaries from length and width, displaying "Not specified" if either is missing.
 * Never conflates plot area with linear dimensions.
 */
export function formatDimensionsDisplay(
  length?: number | string | null,
  width?: number | string | null,
  unit: 'sq. ft.' | 'sq. m.' | 'ft' | 'm' = 'sq. ft.'
): string {
  const numLength = typeof length === 'string' && length !== '' ? Number(length) : length
  const numWidth = typeof width === 'string' && width !== '' ? Number(width) : width
  const linearUnit = unit === 'sq. m.' || unit === 'm' ? 'm' : 'ft'
  if (
    typeof numLength === 'number' &&
    !isNaN(numLength) &&
    numLength > 0 &&
    typeof numWidth === 'number' &&
    !isNaN(numWidth) &&
    numWidth > 0
  ) {
    return `${numLength} ${linearUnit} × ${numWidth} ${linearUnit}`
  }
  return 'Not specified'
}

/**
 * Formats target project budget, displaying "Not set" when unset.
 */
export function formatTargetBudgetDisplay(
  budget?: number | null,
  currencyCode = 'INR',
  currencySymbol = '₹'
): string {
  if (typeof budget === 'number' && !isNaN(budget) && budget > 0) {
    return `${currencySymbol}${budget.toLocaleString()} (${currencyCode})`
  }
  return 'Not set'
}
