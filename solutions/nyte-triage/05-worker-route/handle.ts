export async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    const jsonHeaders = { 'Content-Type': 'application/json' };

    const notFound = () =>
        new Response(JSON.stringify({ error: 'not_found' }), {
            status: 404,
            headers: jsonHeaders,
        });

    const methodNotAllowed = (allowed: string) =>
        new Response(JSON.stringify({ error: 'method_not_allowed' }), {
            status: 405,
            headers: { ...jsonHeaders, Allow: allowed },
        });

    const unsupportedMediaType = () =>
        new Response(JSON.stringify({ error: 'unsupported_media_type' }), {
            status: 415,
            headers: jsonHeaders,
        });

    const invalidJson = () =>
        new Response(JSON.stringify({ error: 'invalid_json' }), {
            status: 400,
            headers: jsonHeaders,
        });

    // Route handling
    if (path === '/health') {
        if (method !== 'GET') return methodNotAllowed('GET');
        return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: jsonHeaders,
        });
    }

    if (path === '/echo') {
        if (method !== 'POST') return methodNotAllowed('POST');

        const ct = request.headers.get('content-type')?.toLowerCase() ?? '';
        if (!ct.includes('application/json')) return unsupportedMediaType();

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return invalidJson();
        }

        // Ensure payload is object or array
        if (
            typeof payload !== 'object' ||
            payload === null ||
            Array.isArray(payload) === false && Object.prototype.toString.call(payload) !== '[object Object]'
        ) {
            // Even if it's a primitive, we still echo it as JSON per spec (but spec said object or array)
            // Here we treat non-object/array as invalid
            return invalidJson();
        }

        return new Response(JSON.stringify(payload), {
            status: 200,
            headers: jsonHeaders,
        });
    }

    return notFound();
}
