import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://wfcehjbrvpgvpkifmzvw.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndmY2VoamJydnBndnBraWZtenZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzNTQ2NDUsImV4cCI6MjA5NjkzMDY0NX0.wA1AwqBKLXW84MxLpfRT2r7RJ4eeRhrin1z8bEf0FMQ'
)
