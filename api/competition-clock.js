export default function competitionClock(request, response) {
    response.setHeader('Cache-Control', 'private, no-store, max-age=0');
    if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET');
        return response.status(405).end();
    }
    return response.status(200).json({ serverTimeMs: Date.now() });
}
