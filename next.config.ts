import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    // Short link for the DearSkin booth page: fvlnzm.my/booth
    return [{ source: "/booth", destination: "/booth/index.html", permanent: false }];
  },
};

export default nextConfig;
