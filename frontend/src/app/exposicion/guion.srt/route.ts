import { srt } from '@/lib/guion';

export const dynamic = 'force-static';

export const GET = () =>
  new Response(srt(), { headers: { 'Content-Type': 'application/x-subrip; charset=utf-8' } });
