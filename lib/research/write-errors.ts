export class ResearchWriteLimit extends Error {}

export function throwWriteError(code: string, message: string): never {
  if (code === 'PT429') throw new ResearchWriteLimit()
  throw new Error(message)
}
