import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { useRef } from "react";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Frame } from "@/components/frame";
import { loadPublicCatalog } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  loader: () => loadPublicCatalog(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LUMINA" },
      { name: "description", content: "A glass atelier you can retitle for any kind of store." },
      { name: "theme-color", content: "#f4efe9" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,560&family=Outfit:wght@300;400;500;600&display=swap",
      },
    ],
  }),
  component: function Root() {
    const pub = Route.useLoaderData();
    const once = useRef(false);
    if (!once.current) {
      once.current = true;
      const cur = useStore.getState();
      if (pub?.durable && !cur.adminOn) {
        useStore.setState({
          settings: { ...cur.settings, ...pub.settings, adminPasswordHash: cur.settings.adminPasswordHash },
          categories: pub.categories,
          products: pub.products,
          coupons: pub.coupons,
          reviews: pub.reviews,
          notes: pub.notes,
          hero: pub.hero,
          hydrated: true,
        });
      } else {
        useStore.setState({ hydrated: true });
      }
    }
    return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Frame>
            <Outlet />
          </Frame>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
    );
  },
});
