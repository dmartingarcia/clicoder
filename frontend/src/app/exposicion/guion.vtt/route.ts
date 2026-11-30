import { vtt } from '@/lib/guion';

export const dynamic = 'force-static';

export const GET = () =>
  new Response(vtt(), { headers: { 'Content-Type': 'text/vtt; charset=utf-8' } });
