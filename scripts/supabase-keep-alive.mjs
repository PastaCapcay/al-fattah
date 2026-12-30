const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).replace(/\/+$/, '');

const supabaseKey =
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

const table = process.env.SUPABASE_KEEPALIVE_TABLE || 'announcements';

if (!supabaseUrl || !supabaseKey) {
  console.error(
    'Missing required environment variables: SUPABASE_URL and SUPABASE_ANON_KEY.'
  );
  console.error(
    'Set them in GitHub Repository Secrets (Settings -> Secrets and variables -> Actions) or your local environment.'
  );
  process.exit(1);
}

const endpoint = `${supabaseUrl}/rest/v1/${encodeURIComponent(table)}?select=id&limit=1`;

async function pingSupabase() {
  const startedAt = new Date().toISOString();

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: supabaseKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(15000),
  });

  const bodyText = await response.text();

  if (!response.ok) {
    console.error(
      `[${startedAt}] Keep-alive failed (${response.status} ${response.statusText}): ${bodyText}`
    );
    process.exit(1);
  }

  let rowCount = 'unknown';
  try {
    const parsed = JSON.parse(bodyText);
    if (Array.isArray(parsed)) {
      rowCount = parsed.length;
    }
  } catch {
    // Keep rowCount as 'unknown' if response body is not JSON array.
  }

  console.log(
    `[${startedAt}] Supabase keep-alive OK (${response.status}) - table="${table}", rows=${rowCount}`
  );
}

pingSupabase().catch((err) => {
  console.error(`[${new Date().toISOString()}] Keep-alive error:`, err);
  process.exit(1);
});
