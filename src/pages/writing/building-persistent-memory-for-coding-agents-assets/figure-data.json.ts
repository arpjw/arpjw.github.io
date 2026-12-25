import type {APIRoute} from 'astro';
import data from '../../../data/measurements.json?raw';
export const GET: APIRoute = () => new Response(data, {headers:{'Content-Type':'application/json; charset=utf-8'}});
