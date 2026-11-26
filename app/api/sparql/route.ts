import { NextRequest, NextResponse } from 'next/server';
import { buildSearchQuery, executeSparql, SearchParams } from '@/lib/sparql';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const params: SearchParams = {
    query: searchParams.get('q') || '',
    era: searchParams.get('era') || 'all',
    genre: searchParams.get('genre') || 'all',
    year: searchParams.get('year') || 'all',
  };

  const sparqlQuery = buildSearchQuery(params);
  const result = await executeSparql(sparqlQuery, params);

  return NextResponse.json({
    status: 'success',
    count: result.songs.length,
    source: result.source,
    endpoint: result.endpoint,
    sparqlQuery: result.sparqlQuery,
    data: result.songs,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sparqlQuery = body.query || buildSearchQuery(body);
    const result = await executeSparql(sparqlQuery, body);

    return NextResponse.json({
      status: 'success',
      count: result.songs.length,
      source: result.source,
      endpoint: result.endpoint,
      sparqlQuery: result.sparqlQuery,
      data: result.songs,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { status: 'error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
