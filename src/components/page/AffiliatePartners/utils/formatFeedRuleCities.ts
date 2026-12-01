export function formatFeedRuleCity(
  token: string,
  cityRadiusMiles?: Record<string, number> | null
): string {
  if (!cityRadiusMiles) return token
  const match = Object.entries(cityRadiusMiles).find(
    ([key]) => key.trim().toLowerCase() === token.trim().toLowerCase()
  )
  const miles = match ? Number(match[1]) : NaN
  if (!Number.isInteger(miles) || miles < 1) return token
  return `${token} (${miles} mi)`
}

export function formatFeedRuleCities(
  cities: string[] | null | undefined,
  cityRadiusMiles?: Record<string, number> | null
): string {
  if (!cities?.length) return 'All'
  return cities.map((token) => formatFeedRuleCity(token, cityRadiusMiles)).join(', ')
}
