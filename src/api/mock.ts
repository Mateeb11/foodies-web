export async function mockFetch(_m: string, _p: string, _b: unknown, _t: string | null): Promise<Response> {
  return new Response(null, { status: 501 });
}
