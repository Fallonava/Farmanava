const fs = require('fs');
const path = require('path');
const routesDir = 'f:/Farmanava/frontend/apps/web-internal/src/routes';

const files = fs.readdirSync(routesDir).filter(f => f.endsWith('.tsx') && f !== '__root.tsx' && f !== 'login.tsx');

for (const file of files) {
  const filePath = path.join(routesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Remove import { AppShell }
  content = content.replace(/import\s+\{\s*AppShell\s*\}\s+from\s+['"].\/index['"]\n?/g, '');
  content = content.replace(/import\s+\{\s*AppShell\s*\}\s+from\s+['"]\.\.?\/.*['"]\n?/g, '');

  // For index.tsx we don't want to replace the AppShell declaration!
  if (file !== 'index.tsx') {
    content = content.replace(/<AppShell[^>]*>/g, '<div className="p-6">');
    content = content.replace(/<\/AppShell>/g, '</div>');
  } else {
    // inside Dashboard of index.tsx
    content = content.replace(/<AppShell[^>]*>/g, '<div className="p-6">');
    content = content.replace(/<\/AppShell>/g, '</div>');
  }

  fs.writeFileSync(filePath, content);
}
console.log('Refactored pages.');
