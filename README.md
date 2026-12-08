# Prettier plugins

Custom plugins for HTML formatting:

- `prettier-plugin-keep-doctype.mjs`\
   preserves the HTML doctype as "<!DOCTYPE html>".
  
- `prettier-plugin-html-attrs.mjs`\
   puts HTML element attributes on separate lines and adjusts formatting for selected inline and non-inline elements.


## Requirements

- Node.js
- Prettier installed  (`npm install -g prettier`)

## Test
```sh
 npx prettier --plugin="<path>/prettier-plugin-keep-doctype.mjs" --check app.htm
 npx prettier --plugin="<path>/prettier-plugin-html-attrs.mjs" --check app.htm
```

> **Note**: these plugins currently resolve Prettier through a Windows-specific path based on "%APPDATA%".\
  `npx prettier --plugin="file:///C:/Users/<FOLDER>/.prettier-global/prettier-plugin-<NAME>.mjs" --check <FILE>.htm`

