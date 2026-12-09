export class ProvisionError extends Error {}
export function provisionDemo(options?: { missingOnly?: boolean }): Promise<boolean>
