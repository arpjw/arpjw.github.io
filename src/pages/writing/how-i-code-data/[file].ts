import type { APIRoute } from 'astro';
import csv from '../../../../companion/how-i-code/results.csv?raw';
import json from '../../../../companion/how-i-code/figure-data.json?raw';
import archive from '../../../../companion/how-i-code.zip?url&inline';

export function getStaticPaths() {
  return ['results.csv', 'figure-data.json', 'companion.zip'].map(file => ({ params: { file } }));
}
export const GET: APIRoute = ({ params }) => {
  if (params.file === 'results.csv') return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
  if (params.file === 'figure-data.json') return new Response(json, { headers: { 'Content-Type': 'application/json' } });
  if (params.file === 'companion.zip') {
    const bytes = Uint8Array.from(atob(archive.split(',')[1]), char => char.charCodeAt(0));
    return new Response(bytes, { headers: { 'Content-Type': 'application/zip' } });
  }
  return new Response(null, { status: 404 });
};
