// Only actions with a protected implementation belong in this catalog.
export const restrictedApps = [
  { id: 'email-manager', name: 'Inbox', actions: ['read', 'messages.list', 'messages.read', 'messages.send', 'messages.reply', 'messages.forward', 'messages.mark', 'messages.move', 'messages.delete', 'attachments.download', 'drafts.read', 'drafts.create', 'drafts.update', 'drafts.delete', 'campaigns.read', 'campaigns.create', 'campaigns.update', 'campaigns.start', 'campaigns.pause', 'campaigns.cancel', 'campaigns.delete', 'campaigns.results', 'share'] },
  { id: 'whatsapp-manager', name: 'WhatsApp Manager', actions: ['read', 'conversations.read', 'conversations.create', 'messages.read', 'messages.send', 'messages.media.send', 'messages.template.send', 'messages.retry', 'messages.mark', 'media.download', 'contacts.read', 'contacts.create', 'contacts.update', 'contacts.delete', 'instances.connect', 'instances.disconnect', 'instances.qr', 'templates.read', 'templates.create', 'templates.update', 'templates.delete', 'campaigns.read', 'campaigns.create', 'campaigns.update', 'campaigns.start', 'campaigns.pause', 'campaigns.cancel', 'campaigns.delete', 'campaigns.results', 'share'] },
  { id: 'flows', name: 'Flows', actions: ['read', 'create', 'update', 'duplicate', 'delete', 'execute', 'cancel', 'enable', 'disable', 'schedule', 'events', 'webhook', 'runs.read', 'logs.read', 'results.read', 'share'] },
].map(app => ({ ...app, path: `/view/${app.id}/${app.id === 'email-manager' ? 'Home' : 'Index'}`, routes: [['GET', 'local/list', 'read'], ['POST', 'local/action', '$action']] }));

const labels = {
  read:'Consultar recursos',create:'Criar',update:'Editar',duplicate:'Duplicar',delete:'Excluir',execute:'Executar',cancel:'Cancelar execução',enable:'Ativar',disable:'Desativar',schedule:'Configurar agendamento',events:'Configurar evento',webhook:'Configurar webhook',share:'Compartilhar com cargos',
  'messages.list':'Listar mensagens','messages.read':'Ler mensagens','messages.send':'Enviar texto','messages.reply':'Responder','messages.forward':'Encaminhar','messages.mark':'Marcar como lida ou não lida','messages.move':'Mover para pasta','messages.delete':'Excluir mensagem','messages.media.send':'Enviar mídia','messages.template.send':'Enviar template oficial','messages.retry':'Repetir envio',
  'attachments.download':'Baixar anexos','media.download':'Baixar mídia','conversations.read':'Listar conversas','conversations.create':'Abrir conversa',
  'contacts.read':'Listar contatos','contacts.create':'Criar contato','contacts.update':'Editar contato','contacts.delete':'Excluir contato',
  'instances.connect':'Conectar instância','instances.disconnect':'Desconectar instância','instances.qr':'Consultar QR Code',
  'drafts.read':'Consultar rascunhos','drafts.create':'Criar rascunho','drafts.update':'Editar rascunho','drafts.delete':'Excluir rascunho',
  'campaigns.read':'Consultar campanhas','campaigns.create':'Criar campanha','campaigns.update':'Editar campanha pausada','campaigns.start':'Iniciar campanha','campaigns.pause':'Pausar campanha','campaigns.cancel':'Cancelar campanha','campaigns.delete':'Excluir campanha','campaigns.results':'Consultar resultados da campanha',
  'runs.read':'Consultar execuções','logs.read':'Consultar logs','results.read':'Consultar resultados','results.export':'Exportar resultados',
  'search.create':'Preparar pesquisa','search.execute':'Executar pesquisa preparada','search.start':'Criar e iniciar pesquisa','search.cancel':'Cancelar pesquisa','search.delete':'Excluir pesquisa',
  'templates.read':'Consultar e usar templates','templates.create':'Criar template','templates.update':'Editar template','templates.delete':'Excluir template',
};
const topics={messages:'Mensagens',attachments:'Anexos',media:'Mídias',conversations:'Conversas',contacts:'Contatos',instances:'Conexão',drafts:'Rascunhos',campaigns:'Campanhas',runs:'Execuções',logs:'Logs',results:'Resultados',search:'Pesquisas',templates:'Templates'};
export function describeLocalApp(app) {
  const groups=new Map();
  for(const action of app.actions){const label=topics[action.split('.')[0]]||'Geral';if(!groups.has(label))groups.set(label,[]);groups.get(label).push(action);}
  return {...app,actionLabels:{...labels,...app.actionLabels},actionGroups:[...groups].map(([label,actions])=>({label,actions}))};
}
