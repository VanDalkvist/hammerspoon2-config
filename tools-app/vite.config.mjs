import {defineConfig} from "vite";
import tailwindcss from "@tailwindcss/vite";
import {fileURLToPath} from "node:url";

export default defineConfig({
  plugins:[tailwindcss()],
  // Library mode otherwise preserves Node environment lookups in React's bundle.
  define:{"process.env.NODE_ENV":JSON.stringify("production")},
  oxc:{jsx:{runtime:"automatic"}},
  build:{
    lib:{
      entry:fileURLToPath(new URL("./modules/ui/main.jsx",import.meta.url)),
      name:"VanyaToolsPanel", formats:["iife"], fileName:()=>"tools.js", cssFileName:"tools"
    },
    cssCodeSplit:false, sourcemap:false, emptyOutDir:true
  }
});
