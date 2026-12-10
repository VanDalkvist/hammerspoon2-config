import {defineConfig} from "vite";
import tailwindcss from "@tailwindcss/vite";
import {fileURLToPath} from "node:url";

export default defineConfig({
  plugins:[tailwindcss()],
  build:{
    lib:{
      entry:fileURLToPath(new URL("./modules/ui/main.jsx",import.meta.url)),
      name:"VanyaVpnPanel", formats:["iife"], fileName:()=>"vpn.js", cssFileName:"vpn"
    },
    cssCodeSplit:false, sourcemap:false, emptyOutDir:true
  }
});
