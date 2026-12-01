export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load — Mohamed Jasil</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <style>
      body { font: 14px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; background: #000000; color: #ffffff; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; border: 1px solid #2a2a2a; padding: 2rem; }
      h1 { font-size: 1rem; font-weight: 700; text-transform: uppercase; letter-spacing: -0.02em; margin: 0 0 0.5rem; }
      p { color: #aaaaaa; font-size: 0.75rem; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
      a, button { padding: 0.45rem 0.9rem; font: inherit; font-size: 0.75rem; text-transform: uppercase; cursor: pointer; text-decoration: none; border: 1px solid #ffffff; background: #000000; color: #ffffff; }
      .primary { background: #ffffff; color: #000000; font-weight: 700; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on the server. Try refreshing or return home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
