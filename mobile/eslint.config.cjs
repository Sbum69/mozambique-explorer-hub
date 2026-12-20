const expo = require("eslint-config-expo/flat");
module.exports = [
  ...expo,
  {
    ignores: [
      "dist/**",
      ".toolchain/**",
      "android/**",
      "ios/**",
      "src/integrations/supabase/types.ts",
    ],
  },
];
