import { restrictedApps, describeLocalApp } from './local-app-actions.js';
import fs from 'node:fs';
import * as runtime from 'logos';
// Explicit reviewed entry points. A permissionGroups declaration alone is not
// evidence of row isolation or safe alternate routes.
const reviewed = [
  ...restrictedApps,
  { id: 'nutrition-care', name: 'Nutrition Care', path: '/view/nutrition-care/Patient', actions: ['read'], routes: [
    ['GET','bootstrap','read'], ['POST','action','read'], ['GET','pdf','read'],
    ['POST','attachment-link','read'], ['GET','attachment','read'], ['POST','logout','read'],
    ['GET','manifest','read'], ['GET','icon','read'], ['GET','sw','read'],
  ] },
  { id: 'tasks', name: 'Tarefas', path: '/view/tasks/Local', actions: ['read', 'create', 'update', 'delete'] },
  { id: 'calculator', name: 'Calculadora', path: '/view/calculator/Index', actions: ['read'] },
  { id: 'image-to-pdf', name: 'Foto para PDF', path: '/view/image-to-pdf/Index', actions: ['read'] },
  { id: 'cnpj-scraper', name: 'CNPJ Scraper', path: '/view/cnpj-scraper/Home', actions: ['read', 'search.create', 'search.execute', 'search.delete', 'search.start', 'search.cancel', 'results.read', 'results.export', 'templates.read', 'templates.create', 'templates.update', 'templates.delete', 'share'], actionLabels: { read: 'Consultar pesquisas', 'search.start': 'Iniciar pesquisa', 'search.cancel': 'Cancelar pesquisa', 'results.export': 'Exportar resultados', 'templates.read': 'Consultar e usar templates', 'templates.create': 'Criar template', 'templates.update': 'Editar template', 'templates.delete': 'Excluir template', share: 'Compartilhar recursos' }, routes: [
    ['POST','local/create','search.create'], ['POST','local/execute','search.execute'], ['POST','local/delete','search.delete'], ['GET','local/results','results.read'], ['GET', 'local/list', 'read'], ['POST', 'local/start', 'search.start'], ['POST', 'local/cancel', 'search.cancel'],
    ['GET', 'local/export', 'results.export'], ['POST', 'local/templates/save', null], ['POST', 'local/templates/delete', 'templates.delete'], ['POST', 'local/share', 'share'],
  ] },
];
export function localAppRoute(apps, req) {
  for (const app of apps) {
    const route = app.routes?.find(([method, path]) => method === req.method && req.path === `/${app.id}/${path}`);
    if (route) return { app, action: route[2] === '$action' ? String(req.body?.action || '') : route[2] || (req.body?.id ? 'templates.update' : 'templates.create') };
  }
  return null;
}
export function localApps() {
  return reviewed.filter(app => {
    if (!fs.existsSync(new URL(`../${app.id}/package.json`, import.meta.url))) return false;
    try {
      const state = runtime.getDefaultContainer?.().registry.getState(app.id);
      if (state && !['active', 'staging', 'rolled_back'].includes(state.state)) return false;
    } catch { /* Unit hosts can inject only the database facade. */ }
    return true;
  }).map(describeLocalApp);
}
export function pendingLocalApps() {
  return fs.readdirSync(new URL('../', import.meta.url), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !reviewed.some(app => app.id === entry.name) && fs.existsSync(new URL(`../${entry.name}/package.json`, import.meta.url)))
    .map(entry => entry.name).sort();
}
