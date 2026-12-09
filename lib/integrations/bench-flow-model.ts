export const benchFlowVersion = 'optical-r1-r2'

// Same signed ambient-compensated inputs, bounds and coefficients as BenchModel.cpp.
export function benchFlowScore(delta660: number | null | undefined, delta940: number | null | undefined) {
  if (delta660 == null || delta940 == null || !Number.isFinite(delta660) || !Number.isFinite(delta940) ||
    delta660 < -10.86 || delta660 > 9.37 || delta940 < -12.36 || delta940 > 8.96) return null
  const logit = -0.0022307224684864077
    - 0.15877574262427543 * (delta660 - 0.5079047619047619) / 4.5766783952760814
    - 0.08990550177841863 * (delta940 + 0.014952380952380922) / 4.554246605157605
  return 1 / (1 + Math.exp(-logit))
}
