export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) console.info('[moment] Device ingestion is unconfigured.')
}
