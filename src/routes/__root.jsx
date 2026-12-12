import {
  createRootRoute,
  HeadContent,
  Scripts,
  Outlet,
} from "@tanstack/react-router";
import "../style.css";
import "../theme.css";
export const Route = createRootRoute({
  component: () => (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2358e3bc' rx='7'/%3E%3Cpath d='M6 9L13 16L6 23M15 23H26' stroke='%2307291e' stroke-width='3' fill='none'/%3E%3C/svg%3E"
        />
        <title>FalsifyCP · Workbench</title>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        <Scripts />
      </body>
    </html>
  ),
});
